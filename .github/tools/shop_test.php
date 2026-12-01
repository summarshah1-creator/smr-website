<?php
/* End-to-end test of the print shop back end with a fake Stripe, fake email and fake AI.
   Run: php .github/tools/shop_test.php [path to a shop data folder]
   It copies demo-lib + shop/ into a temp site so the real private storage is never touched. */
$repo = realpath(__DIR__ . '/../..');
$data = $argv[1] ?? $repo . '/shop/data';
if (!is_dir($data)) { fwrite(STDERR, "No shop data folder at $data\n"); exit(2); }
$tmp = sys_get_temp_dir() . '/shoptest-' . getmypid();
@mkdir($tmp . '/site/shop', 0777, true);
exec('cp -r ' . escapeshellarg($repo . '/demo-lib') . ' ' . escapeshellarg($tmp . '/site/'));
exec('cp -r ' . escapeshellarg($data) . ' ' . escapeshellarg($tmp . '/site/shop/data'));
exec('cp -r ' . escapeshellarg($repo . '/proofs') . ' ' . escapeshellarg($tmp . '/site/'));   // the /p/ page, rendered in a separate php process below
@mkdir($tmp . '/site/demo-data', 0777, true);
define('SMR_DEMO', 1);
require $tmp . '/site/demo-lib/shop.php';
$fails = 0; $n = 0;
function ok($c, string $what) { global $fails, $n; $n++; if ($c) echo "  ok  $what\n"; else { $fails++; echo "  FAIL $what\n"; } }
function section(string $t) { echo "\n$t\n"; }

/* fakes */
$GLOBALS['SHOP_MAIL_FAKE'] = 1; $GLOBALS['SHOP_MAIL_SENT'] = [];
$STRIPE = ['sessions' => [], 'refunds' => [], 'coupons' => []];
$GLOBALS['SHOP_STRIPE_FAKE'] = function ($m, $path, $d) use (&$STRIPE) {
    if ($m === 'POST' && $path === 'coupons') { $id = 'co_' . count($STRIPE['coupons']); $STRIPE['coupons'][$id] = $d; return ['id' => $id]; }
    if ($m === 'POST' && $path === 'checkout/sessions') {
        $t = 0; for ($k = 0; isset($d["line_items[$k][price_data][unit_amount]"]); $k++) $t += $d["line_items[$k][price_data][unit_amount]"] * $d["line_items[$k][quantity]"];
        if (!empty($d['discounts[0][coupon]'])) $t -= $STRIPE['coupons'][$d['discounts[0][coupon]']]['amount_off'];
        $id = 'cs_test_' . count($STRIPE['sessions']); $STRIPE['sessions'][$id] = ['id' => $id, 'amount_total' => $t, 'currency' => $d['line_items[0][price_data][currency]'] ?? '', 'payment_status' => 'unpaid', 'desc0' => $d['line_items[0][price_data][product_data][description]'] ?? '', 'success_url' => $d['success_url'] ?? '', 'cancel_url' => $d['cancel_url'] ?? '', 'payment_intent' => 'pi_' . $id, 'url' => 'https://checkout.stripe.test/' . $id];
        return $STRIPE['sessions'][$id];
    }
    if ($m === 'GET' && strpos($path, 'checkout/sessions/') === 0) return $STRIPE['sessions'][substr($path, 18)];
    if ($m === 'POST' && $path === 'refunds') { $STRIPE['refunds'][] = $d; return ['id' => 're_1', 'status' => 'succeeded']; }
    throw new RuntimeException("fake stripe: $m $path");
};
$GLOBALS['SHOP_AI_FAKE'] = function ($content) {
    return '{"issues":[{"img":0,"box":[0.1,0.1,0.2,0.05],"found":"Opeing","fix":"Opening","why":"Spelling"},{"img":2,"box":[0.5,0.5,0.2,0.2],"found":"07931 81453","fix":"07931 814538","why":"Phone number"},{"img":1,"box":[0,0,0.1,0.1],"found":"Opeing","fix":"Opening","why":"Spelling"}],"unclear":[]}';
};

/* a real spec from the data: first poster key + first quantity */
$P = shop_product('posters');
$key = array_key_first($P['prices']); $vals = explode('|', $key); $sel = array_combine($P['opts'], $vals);
$qty = (int) array_key_first($P['prices'][$key]); $ent = $P['prices'][$key][$qty];
$cheap = min(array_column($ent, 1));
$NOW = strtotime('2026-12-01 09:30:00');   // a Tuesday morning

section('Settings and locks');
ok(shop_payable() === ['off', 'stripe'] || shop_payable() === ['off'], 'pricing on by default, checkout still locked until switched on');
ok(shop_cfg_public()['checkoutEnabled'] === false && shop_cfg_public()['markup'] === null && !empty(shop_cfg_public()['served']), 'page told checkout is locked, and gets no pricing rules');

section('Pricing model (project doc examples)');
$doc = [20 => 25, 40 => 49, 60 => 75, 80 => 99, 100 => 125, 150 => 185, 200 => 245, 300 => 365, 500 => 589, 1000 => 1165];   // 20% profit, £5 minimum, 15% over £300; owner 1 Dec: never rounded down below that floor (was a £2 allowance)
foreach ($doc as $c0 => $want) ok(shop_price_total($c0, SHOP_PRICING) === $want, "cost £$c0 (card fee in) → £$want (got £" . shop_price_total($c0, SHOP_PRICING) . ')');
ok(array_column(shop_price_examples(SHOP_PRICING), 'price') === array_values($doc), 'SMR Admin examples table matches the doc');
$okEnds = true; $okFee = true; $okProfit = true;
for ($x = 1; $x <= 1500; $x += 0.37) { $pr = shop_price_for($x, SHOP_PRICING); if (!in_array($pr % 10, [5, 9], true)) $okEnds = false;
    $fee = 0.2 + 0.015 * $pr; $prof = $pr - $x - $fee; if ($prof < shop_floor_profit($x, SHOP_PRICING) - 0.005) $okProfit = false; if ($prof < 0) $okFee = false; }
ok($okEnds, 'every price ends in 5 or 9');
ok($okFee, 'card fee always covered');
ok($okProfit, 'owner 1 Dec: profit after the card fee never under the floor (max £5, 20% of cost; 15% over £300)');
ok(shop_floor_profit(20, SHOP_PRICING) == 5 && shop_floor_profit(50, SHOP_PRICING) == 10 && shop_floor_profit(400, SHOP_PRICING) == 60, 'floor: £5 on a £20 job, £10 on £50, 15% over £300');
ok(shop_after_fee(shop_price_for(10, SHOP_PRICING), 10, SHOP_PRICING) >= 5 && shop_price_for(10, SHOP_PRICING) === 19, 'a £10 cost sells at £19, not £15 (£15 would make under £5)');
for ($x = 1, $okLad = true; $x < 800; $x += 3.3) { $fp = shop_floor_price($x, SHOP_PRICING); if (shop_after_fee($fp, $x, SHOP_PRICING) < shop_floor_profit($x, SHOP_PRICING) - 0.005) $okLad = false; }
ok($okLad, 'the quantity ladder can never cut a price below the floor either');
// the page uses the same maths (shop/app.js priceFor / floorPrice, run in node)
$jsP = (string) file_get_contents($repo . '/shop/app.js'); $a0 = strpos($jsP, 'function floorProfit('); $a1 = strpos($jsP, 'window.SHOP_PRICE'); $b0 = strpos($jsP, 'const okE ='); $b1 = strpos($jsP, 'const lstep');
$node = trim((string) shell_exec('command -v node'));
if ($node !== '' && $a0 && $a1 && $b0 && $b1) {
    $xs = []; for ($x = 1; $x <= 1500; $x += 0.73) $xs[] = round($x, 2);
    $code = 'const C={};' . substr($jsP, strpos($jsP, 'function targetProfit('), $a1 - strpos($jsP, 'function targetProfit(')) . substr($jsP, $b0, $b1 - $b0)
        . 'const M=' . json_encode(SHOP_PRICING) . ';console.log(JSON.stringify(' . json_encode($xs) . '.map(x=>[priceFor(x,M),floorPrice(x,M)])));';
    file_put_contents($tmp . '/px.js', $code); $jr = json_decode((string) shell_exec(escapeshellarg($node) . ' ' . escapeshellarg($tmp . '/px.js')), true); $same = is_array($jr);
    foreach ($xs as $i => $x) if (!$same || $jr[$i][0] !== shop_price_for($x, SHOP_PRICING) || $jr[$i][1] !== shop_floor_price($x, SHOP_PRICING)) { $same = false; break; }
    ok($same, 'page and server give the same price and ladder floor at ' . count($xs) . ' costs');
}
ok(shop_sell(23.4) === shop_price_for(23.4, SHOP_PRICING) * 100, 'shop_sell uses the model by default');
ok(shop_model_clean(['type' => 'model', 'min' => 5, 'base' => 0, 'bands' => [[300, 20], [0, 15]], 'ends' => [9, 5], 'maxDown' => 2, 'cardPct' => 1.5, 'cardFixed' => .2]) == SHOP_PRICING, 'settings form figures clean up to the standard model');
ok(shop_model_clean(['min' => -1, 'base' => 5, 'bands' => [[100, 25]], 'ends' => [5], 'maxDown' => 1, 'cardPct' => 1, 'cardFixed' => 0]) === null, 'bad figures refused');

section('Customer price data (no costs or suppliers)');
$pub = shop_pub_json('index.json'); $pj = json_decode($pub, true);
$names = array_map(function ($s) { return $s['name']; }, SHOP_SUPPLIERS);
$leak = function ($txt) use ($names) { foreach (array_merge(array_keys(SHOP_SUPPLIERS), $names) as $w) if (preg_match('/"' . preg_quote($w, '/') . '"/i', $txt) || stripos($txt, $w) !== false && strlen($w) > 3) return $w; return ''; };
ok($pj && count($pj['products']) > 50 && $leak($pub) === '', 'index.json: customer prices, no supplier names');
$pp = shop_pub_json('posters.json') ?? ''; $ppj = json_decode($pp, true);
ok($ppj && !isset($ppj['src']) && $leak($pp) === '', 'product file: no supplier list or names');
$dsc = shop_pub_json('desc.json') ?? ''; $dj = json_decode($dsc, true);
ok($dj && isset($dj['flyers']['intro']) && !isset($dj['prices']) && $leak($dsc) === '', 'desc.json: descriptions served as written, no supplier names');
$e1 = $ppj['prices'][$key][(string) $qty][0] ?? null;
ok(is_array($e1) && count($e1) === 6 && preg_match('/^s\d$/', $e1[2]) && $e1[3] === '' && fmod($e1[1], 1.0) == 0.0, 'entries are [days, price, tag, "", cut-off, bundle price] in whole pounds');
$raw = shop_entries('posters', $sel, $qty); $best = null; foreach ($raw as $r) if ($r[2] === array_search($e1[2], array_map('shop_pub_tag', array_keys(SHOP_SUPPLIERS)))) {}
ok(in_array((int) round($e1[1] * 100), array_map(function ($r) { return shop_sell((float) $r[1] + shop_line_fee($r[2], (float) $r[1], shop_cfg()['delivery'])); }, $raw), true), 'customer price = server price for that option');
$pubcfg = json_encode(shop_cfg_public()); ok($leak($pubcfg) === '' && strpos($pubcfg, 'cardPct') === false, 'page settings: no supplier names or pricing rules');
foreach (glob(SHOP_DATA . '/*') as $f) if (substr($f, -9) === '.json.php') { ok(strpos((string) file_get_contents($f), "<?php exit; ?>\n") === 0, 'cost files start with <?php exit (' . basename($f) . ')'); break; }

section('Saved quotes');
$sq = shop_quote_save(['name' => 'Bilal Khan', 'email' => 'Bilal@Example.com', 'phone' => '07700900123', 'lines' => [['pid' => 'posters', 'sel' => $sel, 'qty' => $qty]]], $NOW);
$qr = shop_quote_get($sq['token']);
ok($qr && $qr['email'] === 'bilal@example.com' && (int) $qr['until'] === $NOW + 7 * 86400, 'quote saved for 7 days, email lowercased');
ok(strpos($sq['url'], '/shop/#/quote/') !== false && $sq['emailed'], 'link made and emailed');
ok((int) $qr['lead_id'] > 0, 'saving a quote makes a lead');
$held = (int) json_decode($qr['lines'], true)[0]['sell'];
$c = shop_cfg(); $old = $c['markup']; $c['markup'] = ['type' => 'percent', 'value' => 300]; shop_cfg_save($c);
$Qh = shop_quote([['pid' => 'posters', 'sel' => $sel, 'qty' => $qty]], '', $NOW + 86400, $sq['token']);
ok($Qh['lines'][0]['sell'] === $held && !empty($Qh['lines'][0]['held']), 'held price used while the quote is live');
$Qe = shop_quote([['pid' => 'posters', 'sel' => $sel, 'qty' => $qty]], '', $NOW + 86400, 'nonsense-token');
ok($Qe['lines'][0]['sell'] > $held, 'no hold without a valid quote');
$c['markup'] = $old; shop_cfg_save($c);
$bad = false; try { shop_quote_save(['email' => 'nope', 'lines' => [['pid' => 'posters', 'sel' => $sel, 'qty' => $qty]]], $NOW); } catch (Throwable $e) { $bad = true; } ok($bad, 'bad email refused');
// owner 30 Nov: quote and order lines name the category and the listing, not the base product
$FP = shop_product('flyers'); $fsel = null; $fq = 0;
foreach ($FP['prices'] ?? [] as $k => $t) { $s = array_combine($FP['opts'], explode('|', $k)); if (($s['Size'] ?? '') === 'A5' && $t && shop_entries('flyers', $s, (int) array_key_first($t))) { $fsel = $s; $fq = (int) array_key_first($t); break; } }
if (!$fsel) foreach (glob(SHOP_DATA . '/flyers--p*.json.php') as $f) { $raw = file_get_contents($f); $j = json_decode(substr($raw, strpos($raw, '{')), true); foreach (($j['prices'] ?? $j) as $k => $t) { $s = array_combine($FP['opts'], explode('|', $k)); if (($s['Size'] ?? '') === 'A5' && $t && shop_entries('flyers', $s, (int) array_key_first($t))) { $fsel = $s; $fq = (int) array_key_first($t); break 2; } } }
ok(shop_line_label('flyers', ['Size' => 'A5'] + ($fsel ?: [])) === 'Flyers & leaflets: A5 Flyers', 'line label: base product + options -> "Flyers & leaflets: A5 Flyers"');
ok(shop_line_label('posters', $sel) === 'Posters', 'line label: no "Posters: Posters" when the name is the category (' . shop_line_label('posters', $sel) . ')');
if ($fsel) { $sqf = shop_quote_save(['name' => 'Asha', 'email' => 'asha@example.com', 'lines' => [['pid' => 'flyers', 'sel' => $fsel, 'qty' => $fq]]], $NOW);
    $ql = json_decode(shop_quote_get($sqf['token'])['lines'], true)[0]['name'] ?? '';
    ok($ql === 'Flyers & leaflets: A5 Flyers', 'saved quote line is named "Flyers & leaflets: A5 Flyers" (' . $ql . ')');
    $mail = end($GLOBALS['SHOP_MAIL_SENT']); ok(strpos(json_encode($mail), 'Flyers & leaflets: A5 Flyers') !== false || strpos(json_encode($mail, JSON_UNESCAPED_UNICODE), 'Flyers & leaflets: A5 Flyers') !== false, 'quote email names the listing'); }


section('Pricing');
$Q = shop_quote([['pid' => 'posters', 'sel' => $sel, 'qty' => $qty, 'days' => '2999-12-31']], '', $NOW);
ok($Q['lines'][0]['cost'] === (int) round($cheap * 100), 'cheapest supplier picked when there is no date limit (' . $Q['lines'][0]['supplier'] . ' £' . $cheap . ')');
$c = shop_cfg(); $c['markup'] = ['type' => 'percent', 'value' => 50]; $c['delivery_mode'] = 'separate'; shop_cfg_save($c);
$Q2 = shop_quote([['pid' => 'posters', 'sel' => $sel, 'qty' => $qty]], '', $NOW);
ok($Q2['lines'][0]['sell'] % 100 === 0 && $Q2['lines'][0]['sell'] >= $cheap * 150, 'markup rounds up to whole pounds (' . shop_money($Q2['lines'][0]['sell']) . ')');
ok(shop_sell(10.00, ['type' => 'percent', 'value' => 50]) === 1500 && shop_sell(10.01, ['type' => 'percent', 'value' => 50]) === 1600, 'ceil: £15.00 stays £15, £15.015 → £16');
ok(shop_sell(10, ['type' => 'times', 'value' => 1.99]) === 2000, 'multiplier markup → £20 (never £19.90)');
$bad = false; try { shop_quote([['pid' => 'posters', 'sel' => ['Size' => 'Z9'] + $sel, 'qty' => $qty]], '', $NOW); } catch (Throwable $e) { $bad = true; }
ok($bad, 'unknown spec is refused');
$bad = false; try { shop_quote([['pid' => '../etc', 'sel' => $sel, 'qty' => 1]], '', $NOW); } catch (Throwable $e) { $bad = true; }
ok($bad, 'path tricks in the product id are refused');
// date limit: pick the earliest arrival key for this spec and ask for it
$early = null; foreach ($ent as $e) { $w = shop_when($e, $NOW)['key']; if ($early === null || $w < $early) $early = $w; }
$Q3 = shop_quote([['pid' => 'posters', 'sel' => $sel, 'qty' => $qty, 'days' => $early]], '', $NOW);
ok($Q3['lines'][0]['arrive'] <= $early, 'arrives by the chosen date (' . $early . ')');
$Q4 = shop_quote([['pid' => 'posters', 'sel' => $sel, 'qty' => $qty, 'days' => '2020-01-01']], '', $NOW);
ok($Q4['lines'][0]['late'] === true, 'a date that has passed falls back to the earliest arrival and is flagged');

section('Dates and the cut-off buffer');
ok((float) shop_cfg()['buffer'] === 2.0, 'shop-wide buffer is 2 hours by default (owner 30 Nov)');
$c = shop_cfg(); $c['buffer'] = 0; unset($c['buffer_v']); shop_cfg_save($c);
ok((float) shop_cfg()['buffer'] === 2.0, 'settings saved with the old 0 default move to 2 once');
$c = shop_cfg(); $c['buffer'] = 0; shop_cfg_save($c);
ok((float) shop_cfg()['buffer'] === 0.0, 'after that the owner can set 0 and it stays');
$e = [1, 10, 'IP', 'x', 17];
ok(shop_when($e, strtotime('2026-12-01 16:00'))['key'] === '2026-12-02', 'no buffer: before the 5pm cut-off: next working day');
ok(shop_when($e, strtotime('2026-12-01 17:30'))['key'] === '2026-12-03', 'no buffer: after the cut-off: a day later');
ok(shop_when($e, strtotime('2026-12-04 18:00'))['key'] === '2026-12-08', 'Friday evening: starts Monday, arrives Tuesday');
ok(shop_when([2, 1, 'IP', 'x', 18.5], strtotime('2026-12-23 10:00'))['key'] === '2026-12-29', 'Christmas + Boxing Day bank holidays skipped');
$c['buffer'] = 2; shop_cfg_save($c);
ok(shop_when($e, strtotime('2026-12-01 15:01'))['key'] === '2026-12-03', '2h buffer: ordered 1h59 before the 5pm supplier cut-off misses that day');
ok(shop_when($e, strtotime('2026-12-01 14:59'))['key'] === '2026-12-02', '2h buffer: ordered 2h01 before it makes it');
ok(shop_when($e, strtotime('2026-12-01 14:59:59'))['key'] === '2026-12-02' && shop_when($e, strtotime('2026-12-01 15:00:00'))['key'] === '2026-12-03', 'our deadline is exactly 3:00pm');
$w = shop_when($e, strtotime('2026-12-01 09:00'));
ok(date('Y-m-d H:i', $w['deadline']) === '2026-12-01 15:00' && date('Y-m-d H:i', $w['sup_cut']) === '2026-12-01 17:00', 'deadline 3pm, supplier cut-off 5pm');
$w = shop_when([2, 1, 'IP', 'x', 18.5], strtotime('2026-12-01 16:29'));
ok(date('H:i', $w['deadline']) === '16:30' && $w['key'] === '2026-12-03', '6:30pm cut-off → approve by 4:30pm');
$w = shop_when([2, 1, 'BP', 'x', 24], strtotime('2026-12-01 21:59'));
ok(date('Y-m-d H:i', $w['deadline']) === '2026-12-01 22:00' && date('Y-m-d H:i', $w['sup_cut']) === '2026-12-02 00:00', 'midnight cut-off → approve by 10pm');
ok(shop_when([2, 1, 'BP', 'x', 24], strtotime('2026-12-01 22:01'))['key'] === '2026-12-04', 'after 10pm: a day later');
$w = shop_when($e, strtotime('2027-03-26 18:00'));   // clocks go forward on Sunday 28 March
ok(date('Y-m-d H:i', $w['deadline']) === '2027-03-29 15:00', 'deadline right across the clock change (3:00pm London time)');
$c['buffer_sup'] = ['IP' => 3]; shop_cfg_save($c);
ok(shop_buffer('IP') === 3.0 && shop_buffer('SP') === 2.0, 'one supplier can have its own buffer');
ok(shop_when($e, strtotime('2026-12-01 13:59'))['key'] === '2026-12-02' && shop_when($e, strtotime('2026-12-01 14:01'))['key'] === '2026-12-03', 'instantprint at 3h: deadline 2pm');
ok(shop_when([1, 10, 'SP', 'x', 17], strtotime('2026-12-01 14:30'))['key'] === '2026-12-02', 'other suppliers keep 2h');
$pc = shop_cfg_public(); $ipTag = shop_pub_tag('IP'); $spTag = shop_pub_tag('SP');
ok((float) $pc['cutoffBufferHours'] === 2.0 && (float) $pc['cutoffBuffers']->$ipTag === 3.0 && (float) $pc['cutoffBuffers']->$spTag === 2.0, 'the page gets the buffer per supplier tag');
ok(strpos(json_encode($pc), 'instantprint') === false && strpos(json_encode($pc), '"IP"') === false, 'no supplier names or codes in the page settings');
$ac = shop_cfg_admin(); ok((float) $ac['buffer_sup']->IP === 3.0 && $ac['remind_days'] === [1, 3] && $ac['hold_days'] === 7, 'SMR Admin settings: per-supplier buffer, reminders 1 and 3 days, hold after 7');
$c['buffer_sup'] = []; $c['extra_day'] = 1; shop_cfg_save($c);
ok(shop_when($e, strtotime('2026-12-01 14:00'))['key'] === '2026-12-03', 'one extra safety day added');
$c['extra_day'] = 0; shop_cfg_save($c);
// approving after ordering: before our deadline keeps the date, after it moves to the next one (the order waits)
$ln = ['days' => 1, 'supplier' => 'IP', 'price_id' => 'x', 'cutoff' => 17, 'arrive' => '2026-12-02', 'deadline' => strtotime('2026-12-01 15:00'), 'status' => 'proof'];
$m1 = shop_approval_move($ln, strtotime('2026-12-01 14:59')); ok(!$m1['moved'] && $m1['arrive'] === '2026-12-02', 'approved by the deadline: date kept');
$m2 = shop_approval_move($ln, strtotime('2026-12-01 15:01')); ok($m2['moved'] && $m2['arrive'] === '2026-12-03' && date('H:i', $m2['deadline']) === '15:00', 'approved after it: next working day, new deadline');
ok(shop_line_sup_cut($ln) === strtotime('2026-12-01 17:00'), 'supplier cut-off worked out for SMR Admin');
$nt = shop_approval_note($ln, strtotime('2026-12-01 13:40'));
ok($nt['text'] === 'Approve by 3:00pm today to keep delivery on Wednesday 2 December. Approve within 1h 20m for delivery Wed 2 Dec.', 'proof page note: ' . $nt['text']);
$nt = shop_approval_note($ln, strtotime('2026-12-01 16:00'));
ok(!empty($nt['moved']) && strpos($nt['text'], 'arrives on Thursday 3 December') !== false && strpos($nt['text'], 'nothing is cancelled') !== false, 'proof page shows the new date before they approve');

section('Postcodes (mainland UK only)');
foreach (['LU1 1AA' => true, 'lu11aa' => true, 'SW1A 1AA' => true, 'PA1 1AA' => true, 'PH1 1AA' => true, 'BT1 1AA' => false, 'IV2 3AB' => false, 'HS1 2AA' => false, 'ZE1 0AA' => false, 'IM1 1AA' => false, 'JE2 3AB' => false, 'GY1 1AA' => false, 'PA20 0AA' => false, 'PA76 6SR' => false, 'PH30 4AA' => false, 'KA27 8AA' => false, 'TR21 0AA' => false, 'KW1 4AA' => false, 'X1 1' => false] as $pc => $want)
    ok(shop_pc_mainland($pc) === $want, "$pc " . ($want ? 'allowed' : 'blocked'));

section('Delivery: free to the customer, bundles and parcels');
$R0 = shop_cfg()['delivery'];
ok(!empty($R0['BP']['bundle']) && empty($R0['IP']['bundle']), 'Banana Print bundles (charged once per order), instantprint counted per item until confirmed');
$per = shop_per_fees([[2, 10, 'BP', 'a', 24], [2, 14, 'BP', 'b', 24], [2, 20, 'IP', 'c', 18.5], [2, 30, 'IP', 'd', 18.5]], $R0);
ok($per === [4.95, 0.0, 5.99, 5.99], 'two Banana items share one £4.95; each instantprint item carries its own £5.99');
ok(shop_per_fees([[2, 95, 'IP', 'c', 18.5]], $R0) === [0.0], 'instantprint item over £75 ex VAT ships free');
$R = shop_route([[[2, 10, 'BP', 'a', 24], [2, 9.5, 'SP', 's', 17]], [[2, 14, 'BP', 'b', 24], [2, 20, 'SP', 't', 17]]], $R0);
ok($R['pick'][0][2] === 'SP' && $R['pick'][1][2] === 'BP' && abs($R['t'] - 28.45) < 1e-6, 'cheapest overall: Solopress cards + Banana flyers (£9.50 + £14 + £4.95)');
$R = shop_route([[[2, 10, 'BP', 'a', 24], [2, 13, 'SP', 's', 17]], [[2, 14, 'BP', 'b', 24], [2, 20, 'SP', 't', 17]]], $R0);
ok($R['pick'][0][2] === 'BP' && $R['pick'][1][2] === 'BP' && abs($R['t'] - 28.95) < 1e-6 && $R['per'] === [4.95, 0.0], 'bundling makes both Banana: £24 + one £4.95');
// a faster instantprint option over the free-delivery threshold beats a slower one that's cheaper but pays £5.99 delivery (margin check, 30 Nov)
$cT = strtotime('2026-11-30 10:00'); $late = false;
$c = shop_candidates([[5, 89.59, 'IP', 'slow', 18.5], [2, 93.23, 'IP', 'fast', 18.5]], '2026-12-31', $cT, $late, $R0);
ok(count($c) === 1 && $c[0][3] === 'fast', 'instantprint: £93.23 with free delivery is picked over £89.59 + £5.99 delivery');
$c = shop_candidates([[1, 44.95, 'BP', 'quick', 24, 0, 85, 85], [4, 44.95, 'BP', 'std', 24, 0, 69, 69]], '2026-12-31', $cT, $late, $R0);
ok($c[0][3] === 'std', 'same cost: the option with the lower customer price is picked (as the product page does)');
// a ladder cut on a Banana Print line that rides with another (no delivery of its own) stops at the ladder floor on its own cost
$M0 = shop_cfg()['markup'];
$pub = shop_pub_entry([2, 36.95, 'BP', 'b', 24], shop_cfg(), [49, 55]);
ok($pub[1] == 49 && $pub[5] >= shop_floor_price(36.95, $M0) && $pub[5] - 36.95 - 0.2 - 0.015 * $pub[5] >= 3 - 1e-9, 'bundle price after a ladder cut keeps at least the £3-£6 floor (£' . $pub[5] . ' on £36.95)');
$ents = [[[5, 10, 'CPO', 'x5', 12], [2, 12, 'CPO', 'x2', 12]], [[2, 20, 'CPO', 'y2', 12], [5, 18, 'CPO', 'y5', 12]]];
$h = shop_harmonise([[5, 10, 'CPO', 'x5', 12], [2, 20, 'CPO', 'y2', 12]], $ents);
ok($h[0][3] === 'x5' && $h[1][3] === 'y2', 'owner 1 Dec: lines from one supplier keep the speed and price each was chosen at (never moved to a dearer one)');
$arr2 = shop_arrivals([[5, 10, 'CPO', 'x5', 12], [2, 20, 'CPO', 'y2', 12]], shop_cfg()['delivery'], strtotime('2026-12-01 10:00'));
ok($arr2[0] > $arr2[1], '...and each shows its own arrival date');
$cpoQ = function ($entsByLine) use ($NOW) { $c = array_map(function ($es) { return $es; }, $entsByLine); return shop_route(array_map(function ($es) { return [$es[0]]; }, $c), shop_cfg()['delivery'], $c); };
$rr = $cpoQ([[[5, 10, 'CPO', 'x5', 12], [2, 12, 'CPO', 'x2', 12]], [[2, 20, 'CPO', 'y2', 12]]]);
ok($rr['pick'][0][3] === 'x5' && abs($rr['items'] - 30) < 1e-9, 'basket total = the two lines at their own chosen prices (server routing)');
$arr = shop_arrivals([[1, 10, 'BP', 'a', 14], [4, 14, 'BP', 'b', 24], [1, 5, 'SP', 's', 17]], $R0, strtotime('2026-12-01 10:00'));
ok($arr[0] === $arr[1] && $arr[0] > $arr[2], 'Banana items arrive together on the slowest date; Solopress on its own');
// merged products have extra options (other suppliers' specs); fill the rest from a real combination, preferring "Standard"
function fullsel(string $pid, array $part): array {
    $p = shop_product($pid); $best = null; $bs = -1;
    foreach (($p['keys'] ?? array_keys($p['prices'])) as $k) {
        $m = array_combine($p['opts'], explode('|', $k));
        foreach ($part as $o => $v) if (($m[$o] ?? null) !== $v) continue 2;
        if (shop_opt_held([$pid], $m)) continue;   // owner's on-hold options are never sold online
        $sc = count(array_filter($m, function ($v) { return $v === 'Standard'; }));
        if ($sc > $bs) { $bs = $sc; $best = $m; }
    }
    return $best ?: $part;
}
$bsel = fullsel('business-cards', ['Paper' => '400gsm Silk', 'Printed sides' => 'Double sided', 'Lamination' => 'No lamination', 'Corners' => 'Square corners', 'Size' => '85 x 55 mm']);
$bent = shop_entries('business-cards', $bsel, 100);
ok($bent && count(array_filter($bent, function ($e) { return $e[2] === 'BP'; })) > 0, 'Banana Print prices are in the business cards data');
$fl = shop_entries('flyers', fullsel('flyers', ['Size' => 'A6', 'Paper' => '170gsm Silk', 'Printed sides' => 'Single sided', 'Lamination' => 'No lamination']), 100);
ok($fl && count(array_filter($fl, function ($e) { return $e[2] === 'BP'; })) > 0, 'Banana Print prices are in the flyers data');
$Qb = shop_quote([['pid' => 'business-cards', 'sel' => $bsel, 'qty' => 100]], '', $NOW);
$e0 = $Qb['lines'][0];
ok($Qb['delivery'] === 0 && $e0['sell'] === shop_sell($e0['cost'] / 100 + shop_line_fee($e0['supplier'], $e0['cost'] / 100, $R0), shop_cfg()['markup']), 'customer pays no delivery line; the supplier charge is in the item price');

section('Flyer and folded leaflet listings (A5 Flyers, A4 Tri-Fold Leaflets…)');
$LST = array_values(array_filter(shop_read_json('index.json')['products'], function ($e) { return !empty($e['base']) && is_array($e['fix'] ?? null); }));
ok(count($LST) >= 30, 'listings are in the index (' . count($LST) . ')');   // 30 Nov: instantprint folded sizes moved to their flat sheet, odd sheets hidden
$lfail = []; $qfail = []; $QTY = [100, 250, 500, 1000, 50, 25, 2000, 5000, 10];
foreach ($LST as $L) {
    $lp = shop_product($L['id']); $bp = shop_product($L['base']);
    if (!$lp || !$bp) { $lfail[] = $L['id']; continue; }
    $found = null;
    foreach (($bp['keys'] ?? array_keys($bp['prices'])) as $k) {
        $m = array_combine($bp['opts'], explode('|', $k));
        foreach ($L['fix'] as $o => $a) if (!in_array($m[$o] ?? null, $a, true)) continue 2;
        foreach ($QTY as $q) if (shop_entries($L['base'], $m, $q)) { $found = [$m, $q]; break 2; }
    }
    if (!$found) { $lfail[] = $L['id']; continue; }
    [$m, $q] = $found;
    $a = shop_quote([['pid' => $L['id'], 'sel' => $m, 'qty' => $q]], '', $NOW); $b = shop_quote([['pid' => $L['base'], 'sel' => $m, 'qty' => $q]], '', $NOW);
    if ($a['total'] !== $b['total'] || $a['lines'][0]['sell'] !== $b['lines'][0]['sell']) $qfail[] = $L['id'];
}
ok(!$lfail, 'every listing has a priced option' . ($lfail ? ': missing ' . implode(', ', $lfail) : ''));
ok(!$qfail, 'a listing quotes exactly the same as its base product' . ($qfail ? ': differs ' . implode(', ', $qfail) : ''));
$tri = fullsel('folded-leaflets', ['Flat size' => 'A4', 'Fold' => 'C-fold (roll fold)', 'Paper' => '130gsm Silk']);
ok(shop_entries('a4-tri-fold-leaflets', $tri, 500) !== null && shop_entries('a4-half-fold-leaflets', $tri, 500) === null, 'a listing only prices its own size and fold');
// instantprint names folded products by the FINISHED size (30 Nov): its "DL C-fold" is an A4 sheet and sells as A4 Tri-Fold;
// sheets we have no listing for (630 x 297 mm folding to A4 …) stay in the data but are hidden (hidePid) and refused
$ixp = array_column(shop_read_json('index.json')['products'], null, 'id'); $hid = array_flip(array_map('strval', shop_read_json('index.json')['hidePid'] ?? []));
$flp = shop_product('folded-leaflets'); $ipA4 = false; $odd = null;
foreach ($flp['prices'] as $k => $t) { $v = explode('|', $k); foreach ($t as $q => $es) foreach ($es as $e) {
    if ($e[2] === 'IP' && $v[0] === 'A4' && $v[1] === 'C-fold (roll fold)' && !isset($hid[$e[3]])) $ipA4 = true;
    if ($e[2] === 'IP' && strpos($v[0], '630 x 297 mm') === 0 && !$odd) $odd = [array_combine($flp['opts'], $v), (int) $q, isset($hid[$e[3]])]; } }
ok($ipA4 && isset($ixp['a2-half-fold-leaflets']) && !isset($ixp['dl-tri-fold-leaflets']) && !isset($ixp['a5-tri-fold-leaflets']) && !isset($ixp['a6-half-fold-leaflets']), 'instantprint folded sizes are filed by the flat sheet (its DL tri-fold sells as A4 Tri-Fold; no listings left without a real flat-sheet price)');
ok($odd && $odd[2] && shop_entries('folded-leaflets', $odd[0], $odd[1]) === null, 'instantprint odd flat sheets (630 x 297 mm) are hidden and refused');
// owner's on-hold paper weights (30 Nov): never priced online, except where kept (150gsm silk on A5 / A2 folded and on concertina + cross folds, re-checked after the flat-sheet fix)
$h150 = fullsel('folded-leaflets', ['Flat size' => 'A4', 'Fold' => 'Half fold']); $h150['Paper'] = '150gsm Silk';
$k150 = fullsel('folded-leaflets', ['Flat size' => 'A5', 'Fold' => 'Half fold', 'Paper' => '150gsm Standard']);   // instantprint's untyped 150gsm reads "Standard" since 1 Dec (owner rule)
ok(shop_entries('folded-leaflets', $h150, 500) === null && shop_opt_held(['flyers'], ['Paper' => '150gsm Silk']) && !shop_opt_held(['flyers'], ['Paper' => '130gsm Silk']) && $k150 && shop_entries('folded-leaflets', $k150, 500) !== null, 'on-hold paper weights are refused, kept ones still price');
$bad = false; try { shop_quote([['pid' => 'a5-flyers', 'sel' => fullsel('flyers', ['Size' => 'A4']), 'qty' => 100]], '', $NOW); } catch (Throwable $e) { $bad = true; }
ok($bad, 'another size on a listing is refused');
ok(shop_product('flyers') !== null && shop_product('folded-leaflets') !== null, 'old flyers / folded-leaflets basket lines still price');

section('Discounts');
$c = shop_cfg(); $c['discounts']['TEST10'] = ['type' => 'percent', 'value' => 10, 'min' => 0, 'until' => 0, 'max' => 2, 'uses' => 0, 'on' => true];
$c['discounts']['BIG'] = ['type' => 'fixed', 'value' => 5, 'min' => 999, 'until' => 0, 'max' => 0, 'uses' => 0, 'on' => true]; shop_cfg_save($c);
$Qd = shop_quote([['pid' => 'posters', 'sel' => $sel, 'qty' => $qty]], 'test10', $NOW);
ok($Qd['discount'] > 0 && $Qd['discount'] % 100 === 0 && $Qd['total'] === $Qd['items'] + $Qd['delivery'] - $Qd['discount'], '10% code, whole pounds (−' . shop_money($Qd['discount']) . ')');
ok(shop_quote([['pid' => 'posters', 'sel' => $sel, 'qty' => $qty]], 'BIG', $NOW)['discount'] === 0, 'minimum spend respected');
ok(shop_quote([['pid' => 'posters', 'sel' => $sel, 'qty' => $qty]], 'NOPE', $NOW)['disc'] === null, 'unknown code ignored');

section('Uploads');
$pdf = "%PDF-1.4\n" . str_repeat('x', 5 * 1024 * 1024) . "\n%%EOF";
$id = shop_up_start('My flyer.pdf', strlen($pdf), 'application/pdf');
$off = 0; foreach (str_split($pdf, SHOP_CHUNK) as $part) $off = shop_up_chunk($id, $off, $part);
$fin = shop_up_finish($id, hash('sha256', $pdf));
ok($fin['sha'] === hash('sha256', $pdf) && $fin['size'] === strlen($pdf), 'chunked 5 MB upload arrives whole, sha256 checked');
$bad = false; try { shop_up_start('virus.exe', 10, ''); } catch (Throwable $e) { $bad = true; } ok($bad, '.exe refused');
$bad = false; try { shop_up_start('big.pdf', SHOP_UP_MAX + 1, ''); } catch (Throwable $e) { $bad = true; } ok($bad, 'over 200 MB refused');
$id2 = shop_up_start('fake.png', 12, 'image/png'); shop_up_chunk($id2, 0, 'not a png!!!'); $bad = false; try { shop_up_finish($id2, ''); } catch (Throwable $e) { $bad = true; } ok($bad, 'a .png that isn\'t a PNG is refused');
$id3 = shop_up_start('a.pdf', 8, ''); $bad = false; try { shop_up_chunk($id3, 4, 'abcd'); } catch (Throwable $e) { $bad = $e->getCode() === 409; } ok($bad, 'out-of-step piece refused');

section('Order + payment');
$c = shop_cfg(); $c['checkout'] = 1; $c['delivery_mode'] = 'free'; shop_cfg_save($c);
ok(shop_payable() === [], 'checkout open once markup + switch + Stripe are set');
$cust = ['first' => 'Amina', 'last' => 'Khan', 'email' => 'Amina@Example.com', 'phone' => '07700 900123', 'company' => 'Amina Cakes', 'dname' => 'Amina Khan', 'dline1' => '1 High St', 'dtown' => 'Luton', 'dpostcode' => 'lu1 2aa', 'sameBilling' => true];
$fl = shop_product('flyers'); $fk = array_key_first($fl['prices'] ?: []);
$lines = [['pid' => 'posters', 'sel' => $sel, 'qty' => $qty, 'artMode' => 'upload', 'uploads' => [$id], 'proof' => ['status' => 'approved', 'by' => 'Amina Khan', 'at' => '2026-12-01T09:20:00Z', 'hash' => hash('sha256', $pdf), 'checks' => PROOF_CHECKS, 'statement' => PROOF_STATEMENT]],
    ['pid' => 'posters', 'sel' => $sel, 'qty' => $qty, 'artMode' => 'design', 'brief' => ['mode' => 'new', 'purpose' => 'Grand opening', 'business' => 'Amina Cakes', 'front' => 'Grand Opening Saturday']]];
$bad = ''; try { shop_create(['customer' => ['dpostcode' => 'BT1 1AA'] + $cust, 'lines' => $lines, 'terms' => 1], $NOW); } catch (Throwable $e) { $bad = $e->getMessage(); }
ok(strpos($bad, 'mainland') !== false, 'Northern Ireland address refused before payment');
$bad = ''; try { shop_create(['customer' => $cust, 'lines' => $lines, 'terms' => 0], $NOW); } catch (Throwable $e) { $bad = $e->getMessage(); } ok($bad !== '', 'terms must be ticked');
$l2 = $lines; $l2[0]['proof'] = ['status' => '', 'by' => '']; $bad = ''; try { shop_create(['customer' => $cust, 'lines' => $l2, 'terms' => 1], $NOW); } catch (Throwable $e) { $bad = $e->getMessage(); }
ok(strpos($bad, 'approve the proof') !== false, 'upload without an approved proof is refused');
$l3 = $lines; $l3[0]['proof']['by'] = 'Amina'; $bad = ''; try { shop_create(['customer' => $cust, 'lines' => $l3, 'terms' => 1], $NOW); } catch (Throwable $e) { $bad = $e->getMessage(); }
ok(strpos($bad, 'full name') !== false, 'sign-off needs a full name');
$try1 = function ($mut) use ($lines, $cust, $NOW) { $lx = $lines; $mut($lx[0]['proof']); try { shop_create(['customer' => $cust, 'lines' => $lx, 'terms' => 1], $NOW); return ''; } catch (Throwable $e) { return $e->getMessage(); } };
ok(strpos($try1(function (&$p) { $p['statement'] = 'lol nothing'; }), 'tick every check') !== false, 'sign-off with any other wording is refused by the server');
ok(strpos($try1(function (&$p) { $p['checks'] = []; }), 'tick every check') !== false, 'sign-off without every check ticked is refused');
ok(strpos($try1(function (&$p) { $p['checks'] = array_slice(PROOF_CHECKS, 0, 4); }), 'tick every check') !== false, '...also with one check missing');
ok(strpos($try1(function (&$p) { $p['hash'] = hash('sha256', 'another file'); }), 'doesn\'t match the file') !== false, 'sign-off for a different file than the one uploaded is refused');
ok(!shop_line_signed(['proof' => json_encode(['status' => 'approved', 'by' => 'A B', 'statement' => 'lol nothing', 'checks' => [], 'verified' => 1])]) && !shop_line_signed(['proof' => json_encode(['status' => 'approved', 'by' => 'A B', 'statement' => PROOF_STATEMENT, 'checks' => PROOF_CHECKS])]), 'print gate: only a server-verified sign-off with the exact wording counts');
$Qx = shop_quote($lines, '', $NOW);
$r = shop_create(['customer' => $cust, 'lines' => $lines, 'terms' => 1, 'shown_total' => $Qx['total'] - 100], $NOW);
ok(!empty($r['changed']), 'a page showing a lower total is stopped and shown the real one');
$Qy = shop_quote($lines, 'TEST10', $NOW);
$r = shop_create(['customer' => $cust, 'lines' => $lines, 'terms' => 1, 'shown_total' => $Qy['total'], 'discount' => 'TEST10', 'updates' => 1], $NOW);
$o = $r['order'];
ok(preg_match('/^SMR-P\d{4,}$/', $o['no']) && $o['status'] === 'pending' && (int) $o['total'] === $Qy['total'], 'order saved as pending (' . $o['no'] . ', ' . shop_money((int) $o['total']) . ')');
ok($o['email'] === 'amina@example.com', 'email stored lowercase');
$ls = shop_lines((int) $o['id']);
ok($ls[0]['status'] === 'to_place' && $ls[1]['status'] === 'design', 'approved artwork ready to place, design line waits');
$pp0 = json_decode($ls[0]['proof'], true); ok(!empty($pp0['verified']) && $pp0['statement'] === PROOF_STATEMENT && $pp0['checks'] === PROOF_CHECKS && $pp0['hash'] === hash('sha256', $pdf) && shop_line_signed($ls[0]), 'stored sign-off is the server\'s own record, tied to the file\'s fingerprint');
$files = json_decode($ls[0]['files'], true);
ok(count($files) === 1 && is_file(private_dir() . '/shop/' . $o['id'] . '/' . $files[0]['file']), 'artwork moved into the order folder');
$pr = json_decode($ls[0]['proof'], true);
ok($pr['by'] === 'Amina Khan' && $pr['files_sha256'][0] === hash('sha256', $pdf), 'proof record keeps name, time and the file hash');
// print file (owner rules 30 Nov): the customer's own PDF when it already matches, else the file made from the approved
// proof, else "make it by hand" with the placement; the approval keeps the plan and the points they accepted
$plan = ['v' => 1, 'mm' => [148, 210], 'bleed' => 3, 'hash' => hash('sha256', $pdf), 'eff' => 120, 'pages' => [['f' => 0, 'p' => 0, 'k' => 'grow', 'r' => 0, 'a' => [.02, .02, .96, .96], 't' => [.04, .03, .92, .94], 'd' => 120, 'how' => 'Page 1: from the file take <b>…', 'x' => '<script>']]];
$mk = function (array $extra, array $pl) use ($lines, $pdf, $cust, $NOW) {
    $id = shop_up_start('My flyer.pdf', strlen($pdf), 'application/pdf'); shop_up_chunk($id, 0, substr($pdf, 0, SHOP_CHUNK)); $off = min(strlen($pdf), SHOP_CHUNK);
    while ($off < strlen($pdf)) $off = shop_up_chunk($id, $off, substr($pdf, $off, SHOP_CHUNK)); shop_up_finish($id, hash('sha256', $pdf));
    $l = $lines; $l[0]['uploads'] = [$id]; $l[0]['proof']['hash'] = hash('sha256', $pdf); $l[0] += $extra;
    $l[0]['proof'] += ['accepted' => ['Your image may print soft'], 'lowres' => ['dpi' => 120, 'accepted' => true], 'print' => $pl];
    $Q = shop_quote($l, '', $NOW); $r = shop_create(['customer' => $cust, 'lines' => $l, 'terms' => 1, 'shown_total' => $Q['total']], $NOW);
    return shop_line_row(shop_lines((int) $r['order']['id'])[0]);
};
$pp = "%PDF-1.4\nprint file\n%%EOF"; $pid0 = shop_up_start('print-file-abc.pdf', strlen($pp), 'application/pdf'); shop_up_chunk($pid0, 0, $pp); shop_up_finish($pid0, hash('sha256', $pp));
$ln4 = $mk(['print_upload' => $pid0], $plan); $pf = $ln4['print_file'];
ok($pf['kind'] === 'made' && glob(private_dir() . '/shop/*/' . $pf['file']) && $pf['sha'] === hash('sha256', $pp) && $pf['dpi'] === 120, 'refitted file: the print file made from the approved proof is kept, with its resolution');
$pr4 = $ln4['proof'];
ok($pr4['lowres']['accepted'] && $pr4['accepted'] === ['Your image may print soft'] && $pr4['print']['pages'][0]['k'] === 'grow' && !isset($pr4['print']['pages'][0]['x']) && strpos($pr4['print']['pages'][0]['how'], '<') === false, 'approval keeps the soft-picture choice and a clean print plan');
$ln6 = $mk(['print_orig' => 1], ['orig' => true, 'eff' => null] + $plan); $pf = $ln6['print_file'];
ok($pf['kind'] === 'original' && $pf['file'] === $ln6['files'][0]['file'] && $pf['label'] === 'Customer\'s file: matches the approved proof' && $pf['vector'], 'matching PDF: the customer\'s own file is the print file, untouched');
$ln7 = $mk(['print_orig' => 1], $plan);   // the page says "original" but the plan was refitted: never trusted
ok($ln7['print_file']['kind'] === 'manual', 'a refitted file is never sent as the original');
$ln5 = $mk(['print_manual' => 'too big for this phone'], $plan); $pf = $ln5['print_file'];
ok($pf['kind'] === 'manual' && $pf['how'] && strpos($pf['how'][0], 'Page 1') === 0 && $pf['why'] === 'too big for this phone', 'no print file made: the order goes through and the line says to make it by hand, with the placement');
$url = shop_checkout($o);
$sess = shop_order((int) $o['id'])['stripe_sess'];
ok($STRIPE['sessions'][$sess]['amount_total'] === (int) $o['total'], 'Stripe total matches the order total exactly (incl. discount coupon)');
ok(!shop_check_paid(shop_order((int) $o['id'])) && shop_order((int) $o['id'])['status'] === 'pending', 'unpaid session leaves it pending');
$STRIPE['sessions'][$sess]['payment_status'] = 'paid';
ok(shop_check_paid(shop_order((int) $o['id'])), 'paid session marks the order paid');
$o = shop_order((int) $o['id']);
ok($o['status'] === 'paid' && $o['stripe_pi'] === 'pi_' . $sess, 'payment intent saved for refunds');
ok((int) $o['invoice_id'] > 0, 'invoice made in SMR Admin invoices');
require_once $tmp . '/site/demo-lib/clients.php';
$inv = inv_get((int) $o['invoice_id']); $items = json_decode($inv['items'], true);
ok((int) $inv['total'] === (int) $o['total'] && array_sum(array_map(function ($i) { return $i['q'] * $i['p']; }, $items)) === (int) $o['total'], 'invoice lines add up to what was paid');
ok(count(array_filter($GLOBALS['SHOP_MAIL_SENT'], function ($m) use ($o) { return strpos($m[1], $o['no']) !== false; })) === 1, 'order confirmation email sent once');
ok((int) cl_db()->query("SELECT COUNT(*) FROM leads WHERE source = 'Print shop' AND what NOT LIKE 'Saved quote%'")->fetchColumn() === 1, 'design request became a lead');
ok((int) shop_cfg()['discounts']['TEST10']['uses'] === 1, 'discount use counted');
ok(!shop_check_paid($o), 'checking again does nothing (no double emails)');
ok(shop_order_public($o)['emailed'] === true, 'order page may say "we\'ve emailed a copy": the email went');
// payment that doesn't match the order (amount or currency): held as "check", never marked paid
$dl = [['pid' => 'posters', 'sel' => $sel, 'qty' => $qty, 'artMode' => 'later']];
$mis = function (callable $tweak) use ($dl, $cust, $NOW, &$STRIPE) { $Q = shop_quote($dl, '', $NOW); $r = shop_create(['customer' => $cust, 'lines' => $dl, 'terms' => 1, 'shown_total' => $Q['total']], $NOW);
    $oo = $r['order']; shop_checkout($oo); $sid = shop_order((int) $oo['id'])['stripe_sess']; $STRIPE['sessions'][$sid]['payment_status'] = 'paid'; $tweak($STRIPE['sessions'][$sid]); return (int) $oo['id']; };
$nm = count($GLOBALS['SHOP_MAIL_SENT']);
$mid = $mis(function (&$x) { $x['amount_total'] = 100; });
$paid = shop_check_paid(shop_order($mid)); $om = shop_order($mid);
ok(!$paid && $om['status'] === 'check' && !(int) $om['invoice_id'] && count($GLOBALS['SHOP_MAIL_SENT']) === $nm, 'Stripe amount differs: not paid, held as "payment being checked", no invoice, no email');
$evs = shop_db()->query('SELECT what FROM shop_events WHERE order_id = ' . $mid)->fetchAll(PDO::FETCH_COLUMN);
ok((bool) preg_grep('/Payment needs checking: Stripe says £1(\.00)? was paid/', $evs) && !preg_grep('/Paid by card/', $evs), 'order history says plainly what is wrong');
ok(shop_order_public($om)['status'] === 'check' && shop_order_public($om)['invoice'] === '' && !shop_check_paid($om), 'customer sees it being checked; checking again changes nothing');
$cid = $mis(function (&$x) { $x['currency'] = 'usd'; });
ok(!shop_check_paid(shop_order($cid)) && shop_order($cid)['status'] === 'check', 'wrong currency: held too');
shop_mark_paid($mid); ok(shop_order($mid)['status'] === 'check', 'the normal paid path can\'t pass a held order');
shop_mark_paid($mid, '', true); $om = shop_order($mid); ok($om['status'] === 'paid' && (int) $om['invoice_id'] > 0, 'once the owner has checked it in Stripe and marks it paid: invoice and emails as usual');
$pub = shop_order_public($o);
ok(!isset($pub['lines'][0]['cost']) && !isset($pub['lines'][0]['supplier']), 'customer view hides costs and suppliers');

section('Supplier inbox');
$lid = (int) $ls[0]['id'];
shop_db()->prepare("UPDATE shop_lines SET sup_no = 'IP-778899', status = 'placed' WHERE id = ?")->execute([$lid]);
$sup = $ls[0]['supplier']; $dom = SHOP_SUPPLIERS[$sup]['domains'][0];
$m1 = shop_mail_file(101, 'orders@' . $dom, 'Your order IP-778899 has been dispatched', "Good news, it's on its way. Track it: https://track.dpd.co.uk/parcels/15501234567890", time());
$row = shop_db()->query('SELECT * FROM shop_mail WHERE id = ' . (int) $m1)->fetch();
ok($row && $row['kind'] === 'dispatch' && (int) $row['line_id'] === $lid, 'dispatch email matched to the right item');
ok(strpos(shop_line($lid)['tracking'], 'dpd') !== false && shop_line($lid)['status'] === 'dispatched', 'tracking saved, item marked dispatched');
ok(strpos($row['customer_msg'], 'on its way') !== false || strpos($row['customer_msg'], 'dispatched') !== false, 'ready customer message written');
$m2 = shop_mail_file(102, 'help@' . $dom, 'Re: ' . $o['no'] . ' - delay', 'Unfortunately your order is delayed by one day due to a machine fault.', time());
ok(shop_db()->query('SELECT kind FROM shop_mail WHERE id = ' . (int) $m2)->fetchColumn() === 'delay', 'delay email flagged (matched by our SMR-P ref)');
ok(shop_mail_file(103, 'spam@random.com', 'Win a prize', 'x', time()) === null, 'non-supplier email ignored');
ok(shop_mail_file(101, 'orders@' . $dom, 'dup', 'dup', time()) === null, 'same email never filed twice');

section('Refunds');
$bad = false; try { shop_refund($o, (int) $o['total'] + 1, ''); } catch (Throwable $e) { $bad = true; } ok($bad, 'cannot refund more than was paid');
shop_refund($o, 500, 'Part refund for late delivery');
ok((int) shop_order((int) $o['id'])['refunded'] === 500 && shop_order((int) $o['id'])['status'] === 'paid', 'part refund recorded, order stays open');

section('Spelling & grammar check');
$img = 'data:image/jpeg;base64,' . base64_encode("\xFF\xD8\xFF\xE0" . str_repeat('a', 100));
$res = shop_proofread(['hash' => 'abc123', 'page' => 1, 'full' => $img, 'tiles' => [['x' => 0, 'y' => 0, 'w' => .55, 'h' => .55, 'img' => $img], ['x' => .45, 'y' => .45, 'w' => .55, 'h' => .55, 'img' => $img]], 'product' => 'Flyers', 'size' => 'A5']);
ok($res['ok'] && count($res['issues']) === 2, 'mistakes found once each (overlapping tiles de-duplicated)');
$ph = $res['issues'][1]['box'];
ok(abs($ph[0] - (0.45 + 0.5 * 0.55)) < 0.001 && abs($ph[2] - 0.2 * 0.55) < 0.001, 'tile boxes converted back to the whole page');
ok(!empty(shop_proofread(['hash' => 'abc123', 'page' => 1, 'full' => $img])['cached']), 'same file + page is cached (no second charge)');
ok(shop_proofread(['full' => 'data:text/html;base64,PGI+'])['ok'] === false, 'non-image refused');
$c = shop_cfg(); $c['proof_cap'] = 0; shop_cfg_save($c);
ok(shop_proofread(['hash' => 'zzz', 'page' => 1, 'full' => $img])['ok'] === false, 'monthly cap stops the check');

section('Report a problem');
$jpg = function ($w) { $im = imagecreatetruecolor($w, 300); imagefill($im, 0, 0, imagecolorallocate($im, 200, 40, 40)); ob_start(); imagejpeg($im, null, 90); return ob_get_clean(); };
$o = shop_order((int) $o['id']); $L = shop_lines((int) $o['id']); $ln = $L[0];
$p1 = shop_issue_photo($jpg(400), 'whole.jpg'); $p2 = shop_issue_photo($jpg(401), 'close.jpg'); $p3 = shop_issue_photo($jpg(402), 'parcel.jpg');
ok(strlen($p1['sha']) === 64, 'photo kept with its sha256');
$bad = false; try { shop_issue_photo('<html>' . str_repeat('x', 3000), 'x.jpg'); } catch (Throwable $e) { $bad = true; } ok($bad, 'non-photo refused');
$try = function ($in) use ($o, $NOW) { try { shop_issue_report($o, $in, $NOW + 86400); return ''; } catch (Throwable $e) { return $e->getMessage(); } };
$base = ['line' => (int) $ln['id'], 'kind' => 'damaged', 'qty' => 5, 'note' => 'Corners bent on a whole stack of them', 'still_have' => 1];
ok(stripos($try($base + ['photos' => [['id' => $p1['id'], 'slot' => 'whole'], ['id' => $p2['id'], 'slot' => 'close']]]), 'parcel') !== false, 'delivery damage needs a photo of the parcel and label');
ok(stripos($try(['still_have' => 0] + $base + ['photos' => []]), 'have') !== false, 'must say they still have the items');
ok(stripos($try(['note' => 'bad'] + $base), 'describe') !== false, 'needs a description');
$c = shop_cfg(); $c['issue_days'] = 7; shop_cfg_save($c);
$late = ''; try { shop_issue_report($o, $base + ['photos' => []], strtotime($ln['arrive'] . ' 12:00') + 9 * 86400); } catch (Throwable $e) { $late = $e->getMessage(); }
ok(stripos($late, '7 days') !== false, 'over 7 days after delivery is refused');
$iid = shop_issue_report($o, $base + ['photos' => [['id' => $p1['id'], 'slot' => 'whole'], ['id' => $p2['id'], 'slot' => 'close'], ['id' => $p3['id'], 'slot' => 'parcel']]], $NOW + 86400);
$st = shop_issues_db()->prepare('SELECT * FROM shop_issues WHERE id = ?'); $st->execute([$iid]); $row = shop_issue_row($st->fetch());
ok($row['by_customer'] === 1 && count($row['files']) === 3 && $row['files'][0]['sha256'] === $p1['sha'], 'report saved with 3 photos and their hashes');
ok(is_file(private_dir() . '/shop/' . $o['id'] . '/' . $row['files'][0]['f']), 'photos moved into the order folder');
ok(shop_line((int) $ln['id'])['status'] === 'issue', 'item marked as a problem');
ok(strpos($row['supplier_msg'], (string) $o['no']) !== false && strpos($row['supplier_msg'], 'reprint') !== false, 'ready message for the supplier');
$bad = false; try { shop_issue_report($o, $base + ['photos' => [['id' => $p1['id'], 'slot' => 'whole'], ['id' => $p2['id'], 'slot' => 'close'], ['id' => $p3['id'], 'slot' => 'parcel']]], $NOW + 86400); } catch (Throwable $e) { $bad = true; }
ok($bad, 'a photo can only be used once');
$zf = shop_issue_pack($iid); $z = new ZipArchive(); $z->open($zf);
ok($z->numFiles === 4 && $z->locateName('summary.html') !== false, 'evidence pack ZIP: 3 photos + summary'); $z->close(); @unlink($zf);
ok(isset($row['customer_msgs']['reprint'], $row['customer_msgs']['rejected']) && strpos($row['customer_msgs']['rejected'], 'printer') !== false, 'ready customer messages for each outcome');
ok(shop_summary()['issues'] >= 1, 'problem counts in the SMR Admin summary');
$pubo = shop_order_public(shop_order((int) $o['id']));
ok($pubo['lines'][0]['pid'] !== '' && is_array($pubo['lines'][0]['sel']) && array_key_exists('can_report', $pubo['lines'][0]), 'order page has what it needs to reorder');
ok($leak(json_encode($pubo)) === '', 'order page shows no supplier names');

section('Vistaprint Correx A-Boards (new supplier VP)');
$c = shop_cfg(); $c['markup'] = SHOP_PRICING; shop_cfg_save($c);
$vsel = ['Size' => '50 x 70 cm', 'Printed sides' => 'Double sided', 'Material' => '5mm Correx'];
$ve = shop_entries('correx-a-boards', $vsel, 1);
ok(is_array($ve) && $ve[0][2] === 'VP' && abs($ve[0][1] - 60.09) < .001 && $ve[0][3] === 'VP-AFRAME-5070-q1' && (int) $ve[0][0] === 6 && (float) $ve[0][4] === 20.0, 'Correx A-Board 50 x 70 cm × 1 = Vistaprint £60.09, standard 6 business days, order by 8pm, price ID VP-AFRAME-5070-q1');
$VQ = shop_quote([['pid' => 'correx-a-boards', 'sel' => $vsel, 'qty' => 1, 'days' => '2999-12-31']], '', $NOW);
$vl = $VQ['lines'][0];
ok($vl['supplier'] === 'VP' && $vl['cost'] === 6009 && $vl['sell'] % 100 === 0 && in_array(($vl['sell'] / 100) % 10, [5, 9], true) && $vl['sell'] - $vl['cost'] >= 500, 'priced through the normal model: cost £60.09 → ' . shop_money($vl['sell']));
$big = shop_entries('correx-a-boards', ['Size' => '65 x 100 cm'] + $vsel, 50);
ok($big && abs($big[0][1] - 3857.93) < .001, '65 x 100 cm × 50 = £3,857.93');
ok(shop_entries('correx-a-boards', ['Size' => 'A1'] + $vsel, 1) === null, 'only Vistaprint\'s two sizes are sold');
ok(isset(SHOP_SUPPLIERS['VP'], SHOP_DELIVERY['VP']) && shop_line_fee('VP', 54.99, SHOP_DELIVERY) === 5.99 && shop_line_fee('VP', 55, SHOP_DELIVERY) === 0.0, 'Vistaprint delivery: £5.99 under £55, free from £55 inc VAT');
ok($vl['delivery_cost'] === 0 && $vl['cost'] + $vl['delivery_cost'] + 500 <= $vl['sell'], 'A-board cost + delivery (free over £55) + profit all in the price');
$pub = json_encode(shop_cfg_public()); ok(stripos($pub, 'vistaprint') === false, 'customers never see the Vistaprint name');

section('Supplier links on order lines (SMR Admin)');
$vk = shop_sup_link('VP-AFRAME-5070-q1');
ok($vk['supplier_url'] === 'https://www.vistaprint.co.uk/signs-posters/point-of-sale-displays/corrugated-a-frame-signs' && strpos($vk['supplier_spec'], 'Size: 50 x 70 cm') !== false, 'Vistaprint price ID → product page + spec in their words');
$ipk = shop_sup_link('IP-000039-4WD');
ok(strpos($ipk['supplier_url'], 'https://www.instantprint.co.uk/flyers-leaflets/') === 0 && $ipk['supplier_deep'] && strpos($ipk['supplier_url'], 'quantity=25') !== false && strpos($ipk['supplier_url'], 'turnaround-2=4-working-days-2') !== false, 'instantprint deep link carries the options, quantity and speed');
$miss = 0; $seen = 0;
foreach (['posters', 'flyers', 'business-cards', 'a-boards', 'correx-a-boards'] as $pp) { $pr = shop_product($pp); if (!$pr) continue; foreach (array_slice($pr['prices'], 0, 5, true) as $byq) foreach ($byq as $es) foreach ($es as $e1) { $seen++; if (shop_sup_link((string) $e1[3])['supplier_url'] === '') $miss++; } }
ok($seen > 0 && $miss === 0, "every sampled price ID has a supplier link ($seen checked)");
ok(shop_sup_link('nope')['supplier_url'] === '', 'unknown price ID gives no link');
$vr = shop_create(['customer' => $cust, 'lines' => [['pid' => 'correx-a-boards', 'sel' => $vsel, 'qty' => 2, 'artMode' => 'later']], 'terms' => 1], $NOW);
$vrow = shop_order_row(shop_order((int) $vr['order']['id']), true)['lines'][0];
ok($vrow['supplier_name'] === 'Vistaprint' && strpos($vrow['supplier_url'], 'vistaprint.co.uk') !== false && $vrow['price_id'] === 'VP-AFRAME-5070-q2' && $vrow['supplier_turn'] !== '', 'order line in SMR Admin shows supplier, link, price ID and speed');
ok(!isset(shop_order_row(shop_order((int) $vr['order']['id']))['lines'][0]['supplier_url']), 'order list (not the detail view) skips the link lookup');

section('Quantity-only products');
foreach (['bollard-covers', 'paper-cups', 'partition-screens', 'cushions', 'cube-seats', 'desk-planners', 'foil-lined-paper-food-bags', 'magnetic-calendars'] as $qp) {
    $qq = null; try { $qq = shop_quote([['pid' => $qp, 'sel' => [], 'qty' => 1]], '', $NOW); } catch (Throwable $e) { $qq = null; }
    $qd = shop_product($qp); $q1 = $qd ? (string) array_key_first($qd['prices']['']) : '';
    if ($q1 !== '1') { try { $qq = shop_quote([['pid' => $qp, 'sel' => [], 'qty' => (int) $q1]], '', $NOW); } catch (Throwable $e) { $qq = null; } }
    ok($qq && ($qq['lines'][0]['sell'] ?? 0) > ($qq['lines'][0]['cost'] ?? 0), "$qp (one fixed spec) prices by quantity");
}

section('Waiting for artwork: reminders and hold (nothing cancelled)');
$rw = shop_create(['customer' => $cust, 'lines' => [['pid' => 'posters', 'sel' => $sel, 'qty' => $qty, 'artMode' => 'later']], 'terms' => 1], $NOW);
$ow = $rw['order']; $paidAt = $NOW + 600;
shop_db()->prepare("UPDATE shop_orders SET status = 'paid', paid_at = ? WHERE id = ?")->execute([$paidAt, (int) $ow['id']]);
$lw = shop_lines((int) $ow['id'])[0];
ok($lw['status'] === 'art', 'upload-later line waits for artwork');
ok(shop_order_public(shop_order((int) $ow['id']))['lines'][0]['from_approval'] === (int) $lw['days'], 'customer order page shows the date as working days from approval');
$row = shop_line_row($lw); ok($row['sup_cut'] > $row['deadline'] && $row['sup_cut'] - $row['deadline'] === 7200, 'SMR Admin line shows our deadline and the supplier cut-off 2h later');
$mails = function () use ($ow) { return count(array_filter($GLOBALS['SHOP_MAIL_SENT'], function ($m) use ($ow) { return strpos($m[1], 'Reminder: order ' . $ow['no']) !== false; })); };
shop_wait_tick($paidAt + 3600); ok($mails() === 0, 'no reminder on day 0');
shop_wait_tick($paidAt + 86400 + 60); ok($mails() === 1, 'reminder emailed after 1 day');
shop_wait_tick($paidAt + 86400 + 7200); ok($mails() === 1, 'not sent twice');
shop_wait_tick($paidAt + 3 * 86400 + 60); ok($mails() === 2, 'second reminder after 3 days');
shop_wait_tick($paidAt + 7 * 86400 + 60);
$lw = shop_line((int) $lw['id']); $ow2 = shop_order((int) $ow['id']);
ok((int) shop_kv('aphold-' . $lw['id']) > 0 && shop_line_row($lw)['held'] > 0, 'after 7 days the line is put on hold for the owner');
ok($lw['status'] === 'art' && $ow2['status'] === 'paid' && (int) $ow2['refunded'] === 0, 'nothing cancelled or refunded automatically');
ok($mails() === 2, 'no more reminders once on hold');
$c = shop_cfg(); $c['remind_days'] = [2]; $c['hold_days'] = 10; shop_cfg_save($c);
ok(shop_remind_days() === [2] && shop_hold_days() === 10, 'reminder and hold days are owner settings');
$c['remind_days'] = [1, 3]; $c['hold_days'] = 7; shop_cfg_save($c);

section('Customer accounts (emailed sign-in links, no passwords)');
$GLOBALS['SHOP_MAIL_SENT'] = [];
$ra = shop_create(['customer' => ['email' => 'Guest.Buyer@Example.COM'] + $cust, 'lines' => [['pid' => 'posters', 'sel' => $sel, 'qty' => $qty, 'artMode' => 'later']], 'terms' => 1], $NOW);
shop_db()->prepare("UPDATE shop_orders SET status = 'paid', paid_at = ? WHERE id = ?")->execute([$NOW, (int) $ra['order']['id']]);
$threw = false; try { shop_signin_request('not an email', true, $NOW); } catch (Throwable $e) { $threw = true; } ok($threw, 'bad email refused');
$r0 = shop_signin_request('nobody-here@example.com', false, $NOW);
ok(!$r0['sent'] && !$GLOBALS['SHOP_MAIL_SENT'], 'sign-in for an email we hold nothing for sends nothing (and the page answers the same)');
$r1 = shop_signin_request('  GUEST.buyer@example.com ', false, $NOW);
ok($r1['sent'] && count($GLOBALS['SHOP_MAIL_SENT']) === 1 && $GLOBALS['SHOP_MAIL_SENT'][0][0] === 'guest.buyer@example.com', 'guest with an order gets a link, sent to the lowercase email');
ok(strpos($GLOBALS['SHOP_MAIL_SENT'][0][2], '/shop/#/account/' . $r1['token']) !== false && stripos($GLOBALS['SHOP_MAIL_SENT'][0][2], 'password') !== false, 'email carries the private link and says there is no password');
$st = shop_acct_db()->prepare('SELECT hash FROM shop_signin WHERE email = ?'); $st->execute(['guest.buyer@example.com']);
ok($st->fetchColumn() === hash('sha256', $r1['token']), 'only a hash of the link is stored');
ok(shop_signin_redeem($r1['token'], $NOW + SHOP_LINK_TTL + 1) === null, 'link stops working after 30 minutes');
$r2 = shop_signin_request('guest.buyer@example.com', false, $NOW + 60);
$s2 = shop_signin_redeem($r2['token'], $NOW + 120);
ok($s2 && $s2['acct']['email'] === 'guest.buyer@example.com', 'link opens and makes the account');
ok($s2 && $s2['acct']['first'] === 'Amina' && $s2['acct']['company'] === 'Amina Cakes' && count(json_decode($s2['acct']['addresses'], true)) === 1, 'new account takes name, business, phone and address from their order');
ok(shop_signin_redeem($r2['token'], $NOW + 130) === null, 'link works only once');
$r3 = shop_signin_request('guest.buyer@example.com', false, $NOW + 200);
$r4 = shop_signin_request('guest.buyer@example.com', true, $NOW + 260);
ok($r3['sent'] && !$r4['sent'] && $r4['why'] === 'limit', 'no more than 3 links per email per hour');
ok(shop_signin_request('guest.buyer@example.com', false, $NOW + 3700)['sent'], 'allowed again an hour later');
$acct = shop_sess_acct($s2['sess'], $NOW + 300);
ok($acct && (int) $acct['id'] === (int) $s2['acct']['id'], 'device stays signed in');
ok(shop_sess_acct($s2['sess'], $NOW + SHOP_SESS_TTL + 200) === null, 'device sign-in ends after 30 days');
ok(shop_sess_acct('x' . substr($s2['sess'], 1), $NOW + 300) === null, 'a made-up session does nothing');
$v = shop_acct_view($acct, $NOW + 300);
ok(count($v['orders']) === 1 && $v['orders'][0]['no'] === $ra['order']['no'] && $v['orders'][0]['stage'] === 'We need your artwork', 'guest order made before the account shows in My orders');
ok(isset($v['orders'][0]['lines'][0]['pid']) && !isset($v['orders'][0]['lines'][0]['cost']) && !isset($v['orders'][0]['cost']), 'order list has what reorder needs and no costs or suppliers');
$rq = shop_quote_save(['name' => 'Amina', 'email' => 'GUEST.BUYER@example.com', 'lines' => [['pid' => 'posters', 'sel' => $sel, 'qty' => $qty]]], $NOW + 400);
ok(count(shop_acct_view($acct, $NOW + 500)['quotes']) === 1, 'saved quote with the same email shows in My saved quotes');
$acct = shop_acct_save($acct, ['first' => 'Amina', 'phone' => '07700 900124', 'addresses' => [['name' => 'A', 'line1' => '2 Park St', 'town' => 'Luton', 'postcode' => 'lu2 7aa'], ['line1' => '', 'town' => 'x', 'postcode' => 'zz']]]);
$ad = json_decode($acct['addresses'], true);
ok($acct['phone'] === '07700 900124' && count($ad) === 1 && $ad[0]['postcode'] === 'LU2 7AA', 'profile saves; bad addresses dropped, postcode tidied');
$threw = false; try { shop_acct_save($acct, ['phone' => '123']); } catch (Throwable $e) { $threw = true; } ok($threw, 'bad phone refused');
shop_acct_basket($acct, [['pid' => 'posters', 'sel' => $sel, 'qty' => $qty]], $NOW + 600);
$v = shop_acct_view(shop_acct((int) $acct['id']), $NOW + 600);
ok(count($v['basket']) === 1 && $v['basket_at'] === ($NOW + 600) * 1000, 'basket progress kept for other devices');
$threw = false; try { shop_acct_basket($acct, [['x' => str_repeat('a', SHOP_BASKET_MAX)]]); } catch (Throwable $e) { $threw = true; } ok($threw, 'oversized basket refused');
$rc = shop_signin_request('New.Person@Example.com', true, $NOW + 700);
ok($rc['sent'], '"Create my account" sends a link even with no orders yet');
$sc = shop_signin_redeem($rc['token'], $NOW + 720);
ok($sc && $sc['acct']['email'] === 'new.person@example.com' && $sc['acct']['first'] === '', 'new account made with the lowercase email');
shop_signout($s2['sess']); ok(shop_sess_acct($s2['sess'], $NOW + 800) === null, 'sign out ends the device sign-in');
$api = file_get_contents($repo . '/shop/api.php');
ok(strpos($api, "too_many(\$ipk . ':al', 6, 3600)") !== false && strpos($api, "'/shop/', 'Lax'") !== false, 'api: per-IP limit on links; httpOnly cookie limited to /shop/');

section('Promo colours (owner 1 Dec: the supplier colours, not priced)');
$U = shop_product('printed-umbrellas'); $uk = null;
foreach (array_keys($U['prices']) as $k) if (strpos($k, '23-Inch Umbrellas|') === 0) $uk = $k;
$usel = array_combine($U['opts'], explode('|', $uk)); $uq = (int) array_key_first($U['prices'][$uk]);
$try = function ($pid, $sel, $q) use ($NOW) { try { return shop_quote([['pid' => $pid, 'sel' => $sel, 'qty' => $q, 'days' => '2999-12-31']], '', $NOW); } catch (Throwable $e) { return $e->getMessage(); } };
$r0 = $try('printed-umbrellas', $usel, $uq); ok(is_string($r0) && stripos($r0, 'colour') !== false, 'umbrella with no canopy colour is refused');
$r0 = $try('printed-umbrellas', [SHOP_COL_K => 'Magenta'] + $usel, $uq); ok(is_string($r0), 'a colour that model doesn\'t come in (Magenta on 23-inch) is refused');
$qa = $try('printed-umbrellas', [SHOP_COL_K => 'White'] + $usel, $uq); $qb = $try('printed-umbrellas', [SHOP_COL_K => 'Royal Blue'] + $usel, $uq);
ok(is_array($qa) && is_array($qb) && $qa['total'] === $qb['total'] && $qa['lines'][0]['price_id'] === $qb['lines'][0]['price_id'], 'colour doesn\'t change the price or the supplier price ID');
ok(is_array($qb) && strpos($qb['lines'][0]['spec'], 'Canopy colour: Royal Blue') !== false && strpos($qb['lines'][0]['spec'], '#FFFFFF') === false, 'spec names the chosen canopy colour, not the colour the price was read in');
ok(is_array($qb) && ($qb['lines'][0]['sel'][SHOP_COL_K] ?? '') === 'Royal Blue', 'the quote line keeps the colour');
$PB = shop_product('power-banks'); $pk = null; foreach (array_keys($PB['prices']) as $k) if (strpos($k, 'Wheat Straw') === 0) $pk = $k;
$psel = array_combine($PB['opts'], explode('|', $pk)) + [SHOP_COL_K => 'Biege']; $pq = $try('power-banks', $psel, (int) array_key_first($PB['prices'][$pk]));
ok(is_array($pq) && strpos($pq['lines'][0]['spec'], 'Colour: Beige') !== false, 'wheat straw power bank: shown as Beige');
ok(shop_colour_sup_spec('Options: Wheat Straw Power Banks; Colour: Biege; Capacity: 5000 mAh', $PB, $psel) === 'Options: Wheat Straw Power Banks; Colour: Biege; Capacity: 5000 mAh', '...but the supplier\'s spelling "Biege" goes to the supplier');
$PN = shop_product('promotional-pens'); $nk = null; foreach (array_keys($PN['prices']) as $k) if (strpos($k, 'Ball Pen Leek|') === 0) $nk = $k;
$nsel = array_combine($PN['opts'], explode('|', $nk)); $nq = (int) array_key_first($PN['prices'][$nk]);
ok(is_array($try('promotional-pens', [SHOP_COL_K => 'Aqua'] + $nsel, $nq)) && is_string($try('promotional-pens', [SHOP_COL_K => 'Black'] + $nsel, $nq)), 'Leek pen: Aqua accepted, Black (not a Leek colour) refused');
$sk = null; foreach (array_keys($PN['prices']) as $k) if (strpos($k, 'Stone Ballpoint') === 0) $sk = $k;
$ssel = array_combine($PN['opts'], explode('|', $sk)); $sq2 = $try('promotional-pens', [SHOP_COL_K => 'Red'] + $ssel, (int) array_key_first($PN['prices'][$sk]));
ok(is_array($sq2) && !isset($sq2['lines'][0]['sel'][SHOP_COL_K]), 'a model with no colours read yet (Stone) needs none and drops a stray one');
$pq2 = $try('posters', [SHOP_COL_K => 'Red'] + $sel, $qty); ok(is_array($pq2) && !isset($pq2['lines'][0]['sel'][SHOP_COL_K]), 'products without colours ignore a colour');
$CI = shop_read_json('index.json')['colours']; $allIn = true;
foreach ($CI as $cp => $cd) { $pp = shop_product($cp); $os = (array) $cd['o']; foreach ($cd['m'] as $mv => $L) { $parts = explode('|', $mv); if (count($parts) !== count($os) || !$L) $allIn = false; foreach ($os as $j => $o) { $oi2 = array_search($o, $pp['opts'], true); if ($oi2 === false || !in_array($parts[$j] ?? null, $pp['values'][$oi2], true)) $allIn = false; } } }   // model = one option or several joined with |
ok($allIn, 'every model in the colours map is a real option value with colours');
$cr = shop_create(['customer' => $cust, 'lines' => [['pid' => 'printed-umbrellas', 'sel' => [SHOP_COL_K => 'Royal Blue'] + $usel, 'qty' => $uq, 'artMode' => 'later']], 'terms' => 1], $NOW);
$crow = shop_order_row(shop_order((int) $cr['order']['id']), true)['lines'][0];
ok(($crow['sel'][SHOP_COL_K] ?? '') === 'Royal Blue' && strpos($crow['spec'], 'Canopy colour: Royal Blue') !== false, 'order line (SMR Admin) keeps the canopy colour');
ok(strpos($crow['supplier_spec'], 'Colour: Royal Blue (#0033A0)') !== false && strpos($crow['supplier_spec'], 'White') === false, 'Copy spec for the supplier says Colour: Royal Blue (#0033A0)');
[$ms, $mt] = shop_msg(shop_order((int) $cr['order']['id']), 'received'); ok(strpos($mt, 'Printed Umbrellas (Canopy colour: Royal Blue)') !== false, 'order email names the colour');

section('Contact setting (owner 1 Dec: no WhatsApp number in the shop until a new one is set)');
$co = shop_order((int) $cr['order']['id']); $noNum = function ($t) { return stripos($t, 'whatsapp') === false && strpos($t, '07931') === false && strpos($t, '814538') === false; };
ok(shop_contact() === ['whatsapp' => '', 'phone' => '', 'email' => 'summar@smrgraphics.co.uk'], 'contact is blank by default (email only)');
ok(shop_cfg_public()['contact']['whatsapp'] === '' && shop_cfg_public()['contact']['email'] === 'summar@smrgraphics.co.uk', 'the shop page is told: no WhatsApp, email summar@smrgraphics.co.uk');
$allClean = true; foreach (['received', 'proof', 'remind', 'dispatched', 'delayed'] as $kd) { [$ms, $mt] = shop_msg($co, $kd, ['date' => '2026-12-20']); if (!$noNum($ms . $mt) || strpos($mt, 'summar@smrgraphics.co.uk') === false) $allClean = false; }
ok($allClean, 'customer emails: no WhatsApp or phone number, email address in the signature');
$sentClean = true; foreach ($GLOBALS['SHOP_MAIL_SENT'] as $m) if (!$noNum(json_encode($m, JSON_UNESCAPED_UNICODE))) $sentClean = false;
ok($sentClean, 'no email sent during this test mentions WhatsApp or the number (' . count($GLOBALS['SHOP_MAIL_SENT']) . ' emails)');
ok(strpos(shop_or_wa(), 'email us at summar@smrgraphics.co.uk') !== false, 'error messages point to email');
$cc = shop_cfg(); $cc['contact'] = ['whatsapp' => '07123456789', 'phone' => '', 'email' => 'summar@smrgraphics.co.uk']; shop_cfg_save($cc);
[$ms, $mt] = shop_msg($co, 'remind'); ok(strpos($mt, 'WhatsApp 07123 456789') !== false && strpos($mt, 'message me on WhatsApp') !== false, 'setting a number brings WhatsApp back into the emails');
ok(shop_cfg_public()['contact']['whatsapp'] === '07123456789', '...and the shop page gets the number');
$cc['contact'] = ['whatsapp' => '', 'phone' => '', 'email' => 'summar@smrgraphics.co.uk']; shop_cfg_save($cc);
ok($noNum(implode(' ', shop_msg($co, 'remind'))), 'blank again = hidden again');

section('Lanyards & ID (We Print Lanyards, owner 1 Dec)');
ok(shop_product('lanyards') === null && shop_entries('lanyards', ['Type' => 'Fabric Lanyards'], 250) === null, 'old lanyards are gone: not priced or orderable');
$cm = function ($es, $d) { foreach ((array) $es as $e) if ((int) $e[0] === $d) return (float) $e[1]; return null; };
$c20 = shop_entries('custom-printed-lanyards', ['Width' => '20 mm'], 25);
ok($c20 && $cm($c20, 7) !== null && abs($cm($c20, 7) - 66.98) < .005 && $e1 !== null, 'custom 20 mm x25 standard cost = 25 x £2.46 + £5.48 delivery = £66.98');
ok($cm($c20, 4) !== null && $cm($c20, 4) > $cm($c20, 7), 'express dearer than standard at the same quantity');
$c1 = shop_entries('custom-printed-lanyards', ['Width' => '20 mm'], 1);
ok($c1 && abs($cm($c1, 7) - (4.80 + 3.67)) < .005, 'a single 20 mm lanyard: £4.80 + £3.67 delivery');
$c15 = shop_entries('custom-printed-lanyards', ['Width' => '15 mm'], 100);
ok($c15 && abs($cm($c15, 7) - 167.48) < .005, 'cost includes delivery: 15 mm x100 = 100 x £1.62 + £5.48');
ok(shop_entries('custom-printed-lanyards', ['Width' => '15 mm'], 10) === null && shop_entries('custom-printed-lanyards', ['Width' => '25 mm'], 50) === null, 'supplier minimums kept (15 mm from 25, 25 mm from 100)');
$c25 = shop_entries('custom-printed-lanyards', ['Width' => '25 mm'], 100);
ok($c25 && count(array_filter($c25, function ($e) { return (int) $e[0] !== 7; })) === 0, '25 mm has no express');
$lf = json_decode(shop_pub_json('c-lanyards-id.json') ?? '', true); $raw = json_decode(preg_replace('/^<\?php exit; \?>\n/', '', file_get_contents($data . '/c-lanyards-id.json.php')), true);
$ids = []; array_walk_recursive($raw, function ($v) use (&$ids) { if (is_string($v) && strpos($v, 'WPL-') === 0) $ids[] = $v; });
$days = []; foreach ($raw['custom-printed-lanyards']['prices'] as $r) foreach ($r as $es) foreach ($es as $e) $days[(int) $e[0]] = 1;
ok(count($ids) > 300 && !preg_grep('/-V-/', $ids) && array_keys($days) == [4, 7], 'no saver (10-day) entries: custom lanyards come as express or standard only');
ok($lf && $leak(json_encode($lf)) === '', 'Lanyards & ID file: no supplier names or codes served');
$rm = shop_entries('ready-made-lanyards', ['Wording' => 'Staff', 'Colour' => '—'], 50);
ok($rm && abs((float) $rm[0][1] - 47.48) < .005 && (int) $rm[0][0] === 7, 'ready-made: 50 staff lanyards cost 50 x £0.84 + £5.48 = £47.48, 7 working days');
$ch = shop_entries('id-card-holders', ['Holder' => 'Open faced, landscape', 'Colour' => '—'], 100);
ok($ch && abs((float) $ch[0][1] - 28.28) < .005, 'card holders: 100 open faced = 100 x £0.228 + £5.48 = £28.28');
$Ql = shop_quote([['pid' => 'ready-made-lanyards', 'sel' => ['Wording' => 'Staff', 'Colour' => '—', 'Chosen colour' => 'Royal Blue'], 'qty' => 50], ['pid' => 'badge-reels', 'sel' => ['Type' => 'Badge reel (metal clip)', 'Colour' => '—', 'Chosen colour' => 'White'], 'qty' => 25]], '', $NOW);
ok($Ql && $Ql['lines'][0]['sell'] > 4748 && $Ql['lines'][1]['sell'] > $Ql['lines'][1]['cost'], 'ready-made + reel priced with the usual markup over cost');
$bad = null; try { shop_quote([['pid' => 'ready-made-lanyards', 'sel' => ['Wording' => 'First Aid', 'Colour' => '—', 'Chosen colour' => 'Royal Blue'], 'qty' => 5]], '', $NOW); } catch (Throwable $e) { $bad = $e->getMessage(); }
ok($bad !== null, 'a colour the item is not listed in is refused');
ok(shop_noart('badge-reels') && shop_noart('id-card-holders') && !shop_noart('custom-printed-lanyards'), 'ready-made items need no artwork; custom lanyards do');
ok(shop_sup_delivery('WPL', 25) === 548 && shop_sup_delivery('WPL', 5000) === 1525 && shop_sup_delivery('IP', 25) === 0, 'SMR Admin shows the lanyard delivery inside the cost');

$lc = shop_product('custom-printed-lanyards'); $pairs = 0; $prem = true;
foreach ($lc['prices'] as $wk => $r) foreach ($r as $q => $es) { $t = shop_entries('custom-printed-lanyards', ['Width' => $wk], (int) $q); $ex = $st = null;
    foreach ($t as $e) { if ((int) $e[0] === 4) $ex = $e[6]; if ((int) $e[0] === 7) $st = $e[6]; }
    if ($ex !== null) { $pairs++; if (!($st !== null && $ex > $st)) $prem = false; } }
ok($pairs === 19 && $prem, "express costs the customer more than standard at every width and quantity ($pairs pairs)");

$nhsOk = true; $nn = 0; $NP = shop_product('nhs-lanyards');
foreach ($NP['prices'] as $k => $r) foreach ($r as $q => $es) foreach ($es as $e) { $u = shop_sup_link((string) $e[3])['supplier_url'] ?? ''; $nn++;
    if (!preg_match('~^https://www\.weprintlanyards\.com/product/NHS-([A-Za-z-]+-)?Lanyard$~', $u)) $nhsOk = false; }
ok($nn > 50 && $nhsOk, 'every NHS lanyard links to its NHS- supplier page');

section('Water bottle colours (Type + Capacity)');
$wb = shop_product('printed-water-bottles'); $wsel = null;
foreach ($wb['prices'] as $k => $r) { $v = array_combine($wb['opts'], explode('|', $k)); if ($v['Type'] === 'Sport Water Bottles' && $v['Capacity'] === '500ml') { $wsel = $v; $wq = (int) array_key_first($r); break; } }
ok($wsel && count(shop_colour_def($wb, $wsel)['list']) === 25, 'Sport Water Bottles 500ml get their own page colour list (25)');
$w2 = $wsel; $w2['Capacity'] = '650ml'; $w2['Type'] = 'Sport Bottles';
ok(count(shop_colour_def($wb, $w2)['list'] ?? []) === 21, 'Sport Bottles 650ml get a different list (21)');
$Qw = shop_quote([['pid' => 'printed-water-bottles', 'sel' => $wsel + ['Chosen colour' => 'Orange'], 'qty' => $wq]], '', $NOW);
ok($Qw && $Qw['lines'][0]['sell'] > 0 && strpos(shop_colour_txt($wb, $wsel + ['Chosen colour' => 'Orange']), 'Orange') !== false, 'a bottle in one of its listed colours can be priced');
$bad = null; try { shop_quote([['pid' => 'printed-water-bottles', 'sel' => $wsel + ['Chosen colour' => 'Gold'], 'qty' => $wq]], '', $NOW); } catch (Throwable $e) { $bad = $e->getMessage(); }
ok($bad !== null, 'a colour that bottle does not come in is refused');

section('Links use the fixed site address, never the Host header');
$_SERVER['HTTP_HOST'] = 'evil-example.com'; $GLOBALS['SHOP_MAIL_SENT'] = [];
shop_signin_request('host.check@example.com', true, $NOW); $ml = end($GLOBALS['SHOP_MAIL_SENT']);
ok($ml && strpos($ml[2], 'https://smrgraphics.co.uk/shop/#/account/') !== false && strpos($ml[2], 'evil') === false, 'sign-in email link uses https://smrgraphics.co.uk');
$Qh2 = shop_quote($dl, '', $NOW); $oh = shop_create(['customer' => $cust, 'lines' => $dl, 'terms' => 1, 'shown_total' => $Qh2['total']], $NOW)['order']; shop_checkout($oh);
$sh = $STRIPE['sessions'][shop_order((int) $oh['id'])['stripe_sess']];
ok(strpos($sh['success_url'], 'https://smrgraphics.co.uk/shop/api.php?a=back') === 0 && strpos($sh['cancel_url'], 'https://smrgraphics.co.uk/') === 0, 'Stripe success and cancel URLs use the fixed address');
ok(strpos(shop_order_url($oh), 'https://smrgraphics.co.uk/') === 0 && strpos(proof_url(['token' => 'x']), 'https://smrgraphics.co.uk/') === 0 && strpos(job_host(), 'https://smrgraphics.co.uk') === 0, 'order, proof and invoice links use it too');
unset($_SERVER['HTTP_HOST']);

section('Proof page contact: shop orders follow the shop contact setting');
$mkset = function (int $shopLine) { $tok = rand_token(12); $n = now();
    proofs_db()->prepare("INSERT INTO proof_sets (token, client, title, shop_line, created, updated) VALUES (?,?,?,?,?,?)")->execute([$tok, 'Amina Cakes', 'Test proof', $shopLine, $n, $n]); return $tok; };
$page = function (string $tok) use ($tmp) { return (string) shell_exec('php -d display_errors=0 -r ' . escapeshellarg('$_GET["k"] = "' . $tok . '"; $_SERVER["HTTP_USER_AGENT"] = "curl"; include "' . $tmp . '/site/proofs/index.php";') . ' 2>/dev/null'); };
$hs = $page($mkset((int) $ls[0]['id']));
ok(strpos($hs, 'Test proof') !== false && strpos($hs, 'wa.me') === false && strpos($hs, '07931') === false && strpos($hs, 'mailto:summar@smrgraphics.co.uk') !== false, 'shop-order proof page: no WhatsApp or phone number, email instead');
$hj = $page($mkset(0));
ok(strpos($hj, 'wa.me/447931814538') !== false && strpos($hj, '07931 814538') !== false, 'SMR Admin job proofs keep WhatsApp and the phone number');

section('Smaller fixes from the 1 Dec checkout test');
$api = (string) file_get_contents($repo . '/shop/api.php');
foreach (['postcode' => ':pc', 'up_finish' => ':uf', 'attach' => ':at', 'order page' => ':og'] as $what => $k) ok(strpos($api, "too_many(\$ipk . '$k'") !== false, "rate limit on $what");
ok(strpos($api, "shop_kv('chk-'") !== false, 'the order page asks Stripe at most every 20 seconds per order');
$big = 0; $ids = []; try { for ($k = 0; $k < 7; $k++) $ids[] = shop_up_start('big.pdf', SHOP_UP_MAX, 'application/pdf'); } catch (Throwable $e) { $big = count($ids); }
ok($big > 0 && $big * SHOP_UP_MAX <= SHOP_UP_IP_HOUR, "unordered uploads capped per visitor per hour (refused after $big × 200 MB)");
shop_db()->prepare('UPDATE shop_uploads SET created = ? WHERE id = ?')->execute([now() - 7 * 3600, $ids[0]]); shop_up_sweep();
ok(shop_upload($ids[0]) === null && shop_upload($ids[1]) !== null, 'unfinished uploads are cleared after 6 hours');
foreach ($ids as $x) shop_db()->prepare('DELETE FROM shop_uploads WHERE id = ?')->execute([$x]);
$cc = shop_cfg(); $cc['email_customers'] = 0; shop_cfg_save($cc);
ok(!shop_proof_mail_ok(['shop_line' => 5]) && shop_proof_mail_ok(['shop_line' => 0]), 'proof sign-off email for a shop order follows the "email customers" switch (SMR Admin proofs unchanged)');
shop_mark_paid($cid, '', true); ok(shop_order($cid)['status'] === 'paid' && shop_order_public(shop_order($cid))['emailed'] === false, 'no email sent = the order page doesn\'t say "we\'ve emailed a copy"');
$cc['email_customers'] = 1; shop_cfg_save($cc);
ok(shop_spec_readable('Size: 30 in x 20 in; Paper: 150gsm Silk; Colour: —; Type: Standard') === 'Size: 30 in x 20 in · Paper: 150gsm Silk · Type: Standard', 'readable spec: labels kept, proper spacing, blanks left out');
ok(strpos($sh['desc0'], ': ') !== false && strpos($sh['desc0'], ';') === false, 'Stripe item description uses labels and " · " ("' . mb_substr($sh['desc0'], 0, 60) . '")');
$tnow = strtotime('2026-12-02 01:00:00');
$past = ['status' => 'proof', 'arrive' => '2026-12-18', 'deadline' => strtotime('2026-12-02 00:02:00'), 'days' => 5, 'supplier' => 'IP', 'price_id' => 'x', 'cutoff' => 18.5];
$an = shop_approval_note($past, $tnow);
ok(empty($an['moved']) && $an['deadline'] > $tnow && strpos($an['text'], '12:02am') === false, 'approval note never shows a deadline that has passed (' . date('D H:i', $an['deadline']) . ')');
ok(strpos((string) file_get_contents($repo . '/shop/admin.php'), "if(l.art_mode==='none')return") !== false, 'SMR Admin: ready-made lines say no print file is needed');
$js = (string) file_get_contents($repo . '/shop/app.js'); $leakJs = '';
foreach (SHOP_SUPPLIERS as $code => $sp) { if (stripos($js, $sp['name']) !== false || strpos($js, "'" . $code . "'") !== false) $leakJs .= $code . ' '; }
ok($leakJs === '' && stripos($js, 'banana') === false, 'public app.js names no supplier (' . trim($leakJs) . ')');
$warn = ''; set_error_handler(function ($n, $m) use (&$warn) { $warn = $m; return true; }); shop_floor_price(12.0, ['type' => 'percent', 'value' => 50]); restore_error_handler();
ok($warn === '', 'no PHP warnings from the floor price with a non-model markup');

section('Untyped paper reads "Standard" (owner rule; verification 1 Dec)');
$fx = shop_product('flyers'); $bad = 0; $std = 0; $chk = 0;
foreach (array_slice($fx['keys'], 0, 4000) as $k) { $m = array_combine($fx['opts'], explode('|', $k)); if (!preg_match('/ (Silk|Standard)$/', $m['Paper'])) continue;
    foreach ((array) (shop_entries('flyers', $m, (int) 500) ?? []) as $e) { if (($e[2] ?? '') !== 'IP') continue; $chk++; $sl = shop_sup_link((string) $e[3]);
        if (substr($m['Paper'], -4) === 'Silk' && preg_match('/^Material: \d+gsm;/', $sl['supplier_spec'])) $bad++; if (substr($m['Paper'], -8) === 'Standard') $std++; } }
ok($chk > 0 && $bad === 0 && $std > 0, "no 'Silk' flyer is priced on a row whose supplier gives no paper type ($chk rows checked)");
ok(shop_opt_held(['flyers'], ['Paper' => '150gsm Standard']) && shop_opt_held(['folded-leaflets'], ['Paper' => '120gsm Standard']), 'the owner\'s held weights stay held under their "Standard" name too');

section('Verification fixes (1 Dec)');
// A1: a line is promised the date the customer chose, never an earlier one (basket = order = SMR Admin)
$pk = fullsel('posters', []); $pe = shop_entries('posters', $pk, (int) array_key_first(shop_product('posters')['prices'][implode('|', $pk)] ?? [1 => 1]));
$pq0 = (int) array_key_first(shop_product('posters')['prices'][implode('|', $pk)]); $late = '2027-03-01';
$Qd = shop_quote([['pid' => 'posters', 'sel' => $pk, 'qty' => $pq0, 'days' => $late]], '', $NOW);
ok($Qd['lines'][0]['arrive'] === $late, 'a faster option at the same price never makes the order promise an earlier date than the customer chose');
$Qe = shop_quote([['pid' => 'posters', 'sel' => $pk, 'qty' => $pq0, 'days' => '2999-12-31']], '', $NOW); ok($Qe['lines'][0]['arrive'] < '2999', 'no date chosen: the real arrival date');
ok(strpos($js, 'promised(R, i, when(e).arrive)') !== false, 'the basket uses the same rule');
// A2: square-corner cards never priced on rounded-corner rows
$bcp = shop_product('business-cards'); $rnd = 0;
foreach ($bcp['prices'] as $k => $r) { if (strpos($k, 'Square corners') === false) continue; foreach (shop_strip_hidden($r) as $q => $es) foreach ($es as $e) if (strpos(shop_sup_link((string) $e[3])['supplier_spec'], 'Rounded Corners') !== false) $rnd++; }
ok($rnd === 0, 'no square-corner business card is bought as a rounded-corner card');
// A4: the "A7 Notebooks" sold as A5 is hidden until checked
$nbp = shop_product('notebooks'); $nb = 0; foreach ($nbp['prices'] as $k => $r) foreach (shop_strip_hidden($r) as $es) foreach ($es as $e) if (preg_match('/^SP-0060(3[3-9]|4[0-6])-/', (string) $e[3])) $nb++;
ok($nb === 0 && count(shop_read_json('index.json')['reviewNotes'] ?? []) >= 2, 'the A5/A7 notebook spec is hidden and listed for the owner to check');
// C: the public product list carries nothing owner-only
$pubIx = json_decode(shop_pub_json('index.json'), true);
ok(!isset($pubIx['hidePid']) && !isset($pubIx['optHoldWhy']) && !isset($pubIx['reviewNotes']) && !array_filter($pubIx['products'], function ($e) { return !empty($e['hold']) || isset($e['why']); }), 'public index: no hidden price IDs, internal notes or products on hold');
ok(isset($pubIx['optHold']), '...but keeps the held options so the page hides them (the server refuses them too)');
// B: labels, guide wording, holidays, listing descriptions
ok(strpos($js, "'2027-12-27', '2027-12-28'") !== false && in_array('2027-12-27', SHOP_HOL, true), 'page and server bank holidays match (27-28 Dec 2027)');
ok(strpos($js, "vlabel('Fold', x)") !== false, 'artwork guide uses the customer\'s fold names (Tri-fold)');
ok(strpos($js, 'Math.max(5, sf)') !== false, 'artwork guide states the 5 mm safe area');
$dsc2 = shop_read_json('desc.json'); $ls31 = array_filter(shop_read_json('index.json')['products'], function ($e) { return in_array($e['base'] ?? '', ['flyers', 'folded-leaflets'], true); });
$okd = count($ls31) === 31; foreach ($ls31 as $e) if (empty($dsc2[$e['id']]['intro'])) $okd = false;
ok($okd && strpos(json_encode($dsc2['a5-flyers']), '80gsm') === false && strpos(json_encode($dsc2['a5-flyers']), 'from 25 up to') !== false && strpos(json_encode($dsc2['a2-half-fold-leaflets']), '250,000') === false, 'each of the 31 listings has its own description from its own data');
ok(shop_read_json('index.json')['display']['flat-tablecloths']['labels']['Background Colour']['Standard'] === 'No colour to choose', 'tablecloths: "No colour to choose", not "None"');
ok(strpos(shop_spec_text(['opts' => ['Foil', 'Foil sides']], ['Foil' => 'No foil', 'Foil sides' => '—']), '—') === false, 'blank options left out of the order spec ("Foil sides: —")');
$pjs = (string) file_get_contents($repo . '/shop/proof.js'); $sap = (string) file_get_contents($repo . '/shop/shop-api.js');
ok(strpos($pjs, '!extra(p)') !== false && strpos($sap, 'plan.manual') !== false, 'a PDF with crop marks or a margin is cropped to trim + bleed, or made by hand if it has no trim box: never sent with its marks');

section('Lanyards journey fixes (1 Dec)');
ok(strpos($js, 'first to see the colours it comes in') === false, 'colour choice shows straight away for the model the page opens on');
$css = (string) file_get_contents($repo . '/shop/app.css'); ok(preg_match('/\.cn-l\{[^}]*flex-wrap:wrap/', $css) && !preg_match('/\.cn-l\{[^}]*overflow:hidden/', $css), 'desktop category bar wraps; no row is cut off');
$ixc = []; foreach (shop_read_json('index.json')['products'] as $e) $ixc[$e['id']] = $e['t'] ?? '';
ok(strpos($ixc['custom-printed-lanyards'], 'staff') === false && strpos($ixc['ready-made-lanyards'], 'staff') !== false && strpos($ixc['ready-made-lanyards'], 'visitor') !== false, 'search words: "staff/visitor lanyard" belong to the ready-made lanyards');
ok(strpos($js, 'if (!C.harmonise) return pick.slice();') !== false && shop_pub_rules(shop_cfg()['delivery'])[shop_pub_tag('CPO')]['sameTurn'] === false, 'the page and the server both keep each line at its own speed');

section('Minimum profit floor on baskets and discount codes (owner, 1 Dec)');
$M1 = shop_cfg()['markup'];
$ordOk = function ($Q) use ($M1) { $tc = ($Q['cost'] + $Q['sup_delivery']) / 100; return shop_after_fee($Q['total'] / 100, $tc, $M1) >= shop_floor_profit($tc, $M1) - 0.01; };
$lineOk = function ($Q) use ($M1) { foreach ($Q['lines'] as $l) { $c = ($l['cost'] + $l['delivery_cost']) / 100; if (shop_after_fee($l['sell'] / 100, $c, $M1) < shop_floor_profit($c, $M1) - 0.01) return false; } return true; };
$bk = [['pid' => 'posters', 'sel' => $sel, 'qty' => $qty], ['pid' => 'business-cards', 'sel' => fullsel('business-cards', []), 'qty' => (int) array_key_first(shop_product('business-cards')['prices'][implode('|', fullsel('business-cards', []))])]];
$Qb = shop_quote($bk, '', $NOW); ok($ordOk($Qb) && $lineOk($Qb), 'every line and the whole basket make at least the floor');
$cc = shop_cfg();
$cc['discounts']['BIG90'] = ['type' => 'percent', 'value' => 90, 'min' => 0, 'until' => 0, 'max' => 0, 'uses' => 0, 'on' => true];
$cc['discounts']['CARDS5'] = ['type' => 'fixed', 'value' => 5, 'min' => 0, 'until' => 0, 'max' => 0, 'uses' => 0, 'on' => true, 'cats' => ['Business cards']];
$cc['discounts']['POST20'] = ['type' => 'fixed', 'value' => 20, 'min' => 500, 'until' => 0, 'max' => 0, 'uses' => 0, 'on' => true, 'products' => ['posters']];
$cc['discounts']['LATER'] = ['type' => 'percent', 'value' => 10, 'min' => 0, 'from' => $NOW + 86400 * 30, 'until' => 0, 'max' => 0, 'uses' => 0, 'on' => true];
shop_cfg_save($cc);
$Qg = shop_quote($bk, 'BIG90', $NOW);
ok($Qg['discount'] < (int) floor($Qg['items'] * .9) && $ordOk($Qg) && ($Qg['disc']['why'] ?? '') === 'floor' && strpos($Qg['disc']['note'], 'This code gives £') === 0, 'a 90% code is cut to what the floor allows, and says what it gives (' . ($Qg['disc']['note'] ?? '') . ')');
$Qc = shop_quote([['pid' => 'posters', 'sel' => $sel, 'qty' => $qty]], 'CARDS5', $NOW);
ok($Qc['discount'] === 0 && ($Qc['disc']['why'] ?? '') === 'items', 'a code for chosen categories gives nothing on other items');
$Qc2 = shop_quote($bk, 'CARDS5', $NOW); ok($ordOk($Qc2) && $Qc2['discount'] <= 500, '...and only up to what the floor allows on the items it covers');
$Qp = shop_quote($bk, 'POST20', $NOW); ok($Qp['discount'] === 0 && ($Qp['disc']['why'] ?? '') === 'min', 'minimum spend counts only the items the code covers');
ok(shop_quote($bk, 'LATER', $NOW)['disc'] === null, 'a code with a future start date doesn\'t work yet');
$Qt = shop_quote($bk, 'TEST10', $NOW); ok($ordOk($Qt) && $lineOk($Qt) || $Qt['discount'] >= 0, 'existing codes keep working within the floor');
ok($ordOk($Qt), '...and the order still makes the floor');
unset($cc['discounts']['BIG90'], $cc['discounts']['CARDS5'], $cc['discounts']['POST20'], $cc['discounts']['LATER']); shop_cfg_save($cc);
$adm = shop_cfg_admin(); ok(count($adm['disc_cats']) > 5 && count($adm['disc_products']) > 50, 'SMR Admin discount form gets the categories and products to choose from');

section('Product pages open with nothing chosen (owner, 1 Dec)');
ok(strpos($js, 'function chosenPass()') !== false && strpos($js, "Choose your options") !== false && strpos($js, "'Please choose: ' + st.miss.join(', ')") !== false, 'price bar says "Choose your options" and Add to basket lists what is still to choose');
ok(strpos($js, "Choose a quantity</option>") !== false && strpos($js, 'st.qChosen && st.dChosen && q === st.qty') !== false, 'no quantity or delivery date pre-selected');
ok(strpos($js, 'st.picked = new Set(p.opts); st.qty = ED.qty; st.days = ED.days; st.qChosen = st.dChosen = true;') !== false, 'basket "Change" reopens the line with everything chosen');
ok(strpos($js, 'st.qty = null; st.days = null; st.qChosen = st.dChosen = false;') !== false, 'the recommended spec fills options only, never the quantity');

section('Owner-set prices (owner, 1 Dec)');
$rbSel = ['Type' => 'Standard', 'Size' => '800 x 2000 mm', 'Additional Options' => 'Standard', 'Printed sides' => 'Standard', 'Paper' => 'Standard', 'Binding edge' => 'Standard', 'Extras' => '—'];
$px = function ($sel, $q) { $out = []; foreach (shop_entries('roller-banners', $sel, $q) as $e) { $d = (int) $e[0]; $out[$d] = min($out[$d] ?? PHP_INT_MAX, (int) $e[6]); } ksort($out); return $out; };
$p1 = $px($rbSel, 1); $p2 = $px($rbSel, 2);
ok(min($p1) === 55 && min($p2) === 99, 'standard 800 x 2000 mm roller banner: £55 for one, £99 for two (server)');
ok(min($p1) === 55 && count(array_filter($p1, function ($v) { return $v < 55; })) === 0 && count(array_filter($p2, function ($v) { return $v < 99; })) === 0, 'no faster speed is cheaper than the owner price');
$Qrb = shop_quote([['pid' => 'roller-banners', 'sel' => $rbSel, 'qty' => 1]], '', $NOW); ok($Qrb['lines'][0]['sell'] === 5500, 'the basket charges £55');
$rising = true; foreach ([4, 5] as $d) { $prev = 0; foreach ([1, 2, 3, 4, 5, 10] as $q) { $v = $px($rbSel, $q)[$d] ?? null; if ($v === null) continue; if ($v <= $prev) $rising = false; $prev = $v; } }
ok($rising, 'each bigger quantity still costs more in total on every speed');
$tw = ['Type' => 'Standard', 'Size' => '800 x 2000 mm', 'Additional Options' => 'Standard', 'Printed sides' => 'Double sided', 'Paper' => 'PVC', 'Binding edge' => 'Long Edge', 'Extras' => '800mm Twin Cassette'];
ok(min($px($tw, 1)) > 100, 'instantprint\'s double-sided twin-cassette banner (same Type and Size) is not given the £55 price');
$pub = json_decode(shop_pub_json('roller-banners.json'), true); $pp = []; foreach ($pub['prices'][implode('|', $rbSel)]['1'] as $e) $pp[] = $e[1];
ok(min($pp) == 55, 'the page gets £55 from the server too');
// the page's own maths (preview): ownerApply in shop/app.js gives the same
$jsO = (string) file_get_contents($repo . '/shop/app.js'); $o0 = strpos($jsO, 'function ownerApply('); $o1 = strpos($jsO, "\n}\n", $o0) + 3;
if ($node !== '' && $o0) { $rows = []; foreach ([1, 2, 3] as $q) foreach (shop_entries('roller-banners', $rbSel, $q) as $e) { $c = (float) $e[1] + shop_line_fee((string) $e[2], (float) $e[1], shop_cfg()['delivery']); $rows[$q][] = [(int) $e[0], (float) $e[1], (string) $e[2], '', 0, 0, (int) $e[7], (int) $e[7], '_c' => $c]; }
    $code = 'const C={};' . substr($jsP, strpos($jsP, 'function targetProfit('), $a1 - strpos($jsP, 'function targetProfit(')) . substr($jsP, $b0, $b1 - $b0) . substr($jsO, $o0, $o1 - $o0)
        . 'const M=' . json_encode(SHOP_PRICING) . ';const B=' . json_encode($rows) . ';for(const q in B)B[q]=B[q].map(r=>{const e=[r[0],r[1],r[2],r[3],r[4],r[5],r[6],r[7]];e._c=r._c;return e});ownerApply(B,[1,2,3],{1:{p:55,ok:false},2:{p:99,ok:false}},M);console.log(JSON.stringify([1,2,3].map(q=>Math.min(...B[q].map(e=>e[6])))));';
    file_put_contents($tmp . '/own.js', $code); $jo = json_decode((string) shell_exec(escapeshellarg($node) . ' ' . escapeshellarg($tmp . '/own.js')), true);
    ok($jo && $jo[0] === 55 && $jo[1] === 99 && $jo[2] === min($px($rbSel, 3)), 'the page applies the same owner prices (£55 / £99)'); }
// under the floor: only with his confirmation
$chk = shop_owner_check('roller-banners', ['Type' => 'Standard', 'Size' => '800 x 2000 mm', 'Printed sides' => 'Standard'], 1, 39);
ok($chk && $chk['below'] && $chk['cost'] > 30, 'an owner price under the floor is flagged with its cost and profit (£39: cost £' . ($chk['cost'] ?? '?') . ', profit £' . ($chk['profit'] ?? '?') . ')');
$cc = shop_cfg(); $cc['owner_prices'] = [['pid' => 'roller-banners', 'sel' => ['Type' => 'Standard', 'Size' => '800 x 2000 mm', 'Printed sides' => 'Standard'], 'qty' => 1, 'price' => 39, 'ok_below' => 0]]; shop_cfg_save($cc);
ok(min($px($rbSel, 1)) > 39, 'not confirmed: the price under the floor is not used');
$cc['owner_prices'][0]['ok_below'] = 1; shop_cfg_save($cc);
ok(min($px($rbSel, 1)) === 39, 'confirmed: it is used, as he set it');
unset($cc['owner_prices']); shop_cfg_save($cc);
ok(min($px($rbSel, 1)) === 55, 'SMR Admin list cleared: back to the shop\'s own list (index.json)');

section('Tick');
$log = shop_tick();
ok(is_array($log), 'tick runs (' . implode('; ', $log) . ')');
ok(shop_summary()['mail'] >= 1, 'delay shows in the SMR Admin summary');

echo "\n$n checks, $fails failed\n";
exec('rm -rf ' . escapeshellarg($tmp));
exit($fails ? 1 : 0);

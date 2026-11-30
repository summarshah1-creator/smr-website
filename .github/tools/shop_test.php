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
        $id = 'cs_test_' . count($STRIPE['sessions']); $STRIPE['sessions'][$id] = ['id' => $id, 'amount_total' => $t, 'payment_status' => 'unpaid', 'payment_intent' => 'pi_' . $id, 'url' => 'https://checkout.stripe.test/' . $id];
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
ok(shop_payable() === ['markup', 'off', 'stripe'] || shop_payable() === ['markup', 'off'], 'checkout locked with no markup');
ok(shop_cfg_public()['checkoutEnabled'] === false && shop_cfg_public()['markup'] === null, 'page told checkout is locked');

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

section('Dates');
$e = [1, 10, 'IP', 'x', 17];
ok(shop_when($e, strtotime('2026-12-01 16:00'))['key'] === '2026-12-02', 'before the 5pm cut-off: next working day');
ok(shop_when($e, strtotime('2026-12-01 17:30'))['key'] === '2026-12-03', 'after the cut-off: a day later');
ok(shop_when($e, strtotime('2026-12-04 18:00'))['key'] === '2026-12-08', 'Friday evening: starts Monday, arrives Tuesday');
ok(shop_when([2, 1, 'IP', 'x', 18.5], strtotime('2026-12-23 10:00'))['key'] === '2026-12-29', 'Christmas + Boxing Day bank holidays skipped');
$c = shop_cfg(); $c['buffer'] = 2; shop_cfg_save($c);
ok(shop_when($e, strtotime('2026-12-01 15:30'))['key'] === '2026-12-03', '2-hour buffer moves a 5pm cut-off to 3pm');
$c['buffer'] = 0; $c['extra_day'] = 1; shop_cfg_save($c);
ok(shop_when($e, strtotime('2026-12-01 16:00'))['key'] === '2026-12-03', 'one extra safety day added');
$c['extra_day'] = 0; shop_cfg_save($c);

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
$ents = [[[5, 10, 'CPO', 'x5', 12], [2, 12, 'CPO', 'x2', 12]], [[2, 20, 'CPO', 'y2', 12], [5, 18, 'CPO', 'y5', 12]]];
$h = shop_harmonise([[5, 10, 'CPO', 'x5', 12], [2, 20, 'CPO', 'y2', 12]], $ents);
ok($h[0][3] === 'x2' && $h[1][3] === 'y2', 'Cheapest Print Online lines moved to one turnaround (the faster one)');
$arr = shop_arrivals([[1, 10, 'BP', 'a', 14], [4, 14, 'BP', 'b', 24], [1, 5, 'SP', 's', 17]], $R0, strtotime('2026-12-01 10:00'));
ok($arr[0] === $arr[1] && $arr[0] > $arr[2], 'Banana items arrive together on the slowest date; Solopress on its own');
// merged products have extra options (other suppliers' specs); fill the rest from a real combination, preferring "Standard"
function fullsel(string $pid, array $part): array {
    $p = shop_product($pid); $best = null; $bs = -1;
    foreach (($p['keys'] ?? array_keys($p['prices'])) as $k) {
        $m = array_combine($p['opts'], explode('|', $k));
        foreach ($part as $o => $v) if (($m[$o] ?? null) !== $v) continue 2;
        $sc = count(array_filter($m, function ($v) { return $v === 'Standard'; }));
        if ($sc > $bs) { $bs = $sc; $best = $m; }
    }
    return $best ?: $part;
}
$bsel = fullsel('business-cards', ['Paper' => '400gsm Silk', 'Printed sides' => 'Double sided', 'Finish' => 'No lamination', 'Corners' => 'Square corners', 'Size' => '85 x 55 mm']);
$bent = shop_entries('business-cards', $bsel, 100);
ok($bent && count(array_filter($bent, function ($e) { return $e[2] === 'BP'; })) > 0, 'Banana Print prices are in the business cards data');
$fl = shop_entries('flyers', fullsel('flyers', ['Size' => 'A6', 'Paper' => '170gsm Silk', 'Printed sides' => 'Single sided', 'Finish' => 'No lamination']), 100);
ok($fl && count(array_filter($fl, function ($e) { return $e[2] === 'BP'; })) > 0, 'Banana Print prices are in the flyers data');
$Qb = shop_quote([['pid' => 'business-cards', 'sel' => $bsel, 'qty' => 100]], '', $NOW);
$e0 = $Qb['lines'][0];
ok($Qb['delivery'] === 0 && $e0['sell'] === shop_sell($e0['cost'] / 100 + shop_line_fee($e0['supplier'], $e0['cost'] / 100, $R0), shop_cfg()['markup']), 'customer pays no delivery line; the supplier charge is in the item price');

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
$lines = [['pid' => 'posters', 'sel' => $sel, 'qty' => $qty, 'artMode' => 'upload', 'uploads' => [$id], 'proof' => ['status' => 'approved', 'by' => 'Amina Khan', 'at' => '2026-12-01T09:20:00Z', 'hash' => 'abc', 'checks' => [1, 1, 1, 1, 1]]],
    ['pid' => 'posters', 'sel' => $sel, 'qty' => $qty, 'artMode' => 'design', 'brief' => ['mode' => 'new', 'purpose' => 'Grand opening', 'business' => 'Amina Cakes', 'front' => 'Grand Opening Saturday']]];
$bad = ''; try { shop_create(['customer' => ['dpostcode' => 'BT1 1AA'] + $cust, 'lines' => $lines, 'terms' => 1], $NOW); } catch (Throwable $e) { $bad = $e->getMessage(); }
ok(strpos($bad, 'mainland') !== false, 'Northern Ireland address refused before payment');
$bad = ''; try { shop_create(['customer' => $cust, 'lines' => $lines, 'terms' => 0], $NOW); } catch (Throwable $e) { $bad = $e->getMessage(); } ok($bad !== '', 'terms must be ticked');
$l2 = $lines; $l2[0]['proof'] = ['status' => '', 'by' => '']; $bad = ''; try { shop_create(['customer' => $cust, 'lines' => $l2, 'terms' => 1], $NOW); } catch (Throwable $e) { $bad = $e->getMessage(); }
ok(strpos($bad, 'approve the proof') !== false, 'upload without an approved proof is refused');
$l3 = $lines; $l3[0]['proof']['by'] = 'Amina'; $bad = ''; try { shop_create(['customer' => $cust, 'lines' => $l3, 'terms' => 1], $NOW); } catch (Throwable $e) { $bad = $e->getMessage(); }
ok(strpos($bad, 'full name') !== false, 'sign-off needs a full name');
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
$files = json_decode($ls[0]['files'], true);
ok(count($files) === 1 && is_file(private_dir() . '/shop/' . $o['id'] . '/' . $files[0]['file']), 'artwork moved into the order folder');
$pr = json_decode($ls[0]['proof'], true);
ok($pr['by'] === 'Amina Khan' && $pr['files_sha256'][0] === hash('sha256', $pdf), 'proof record keeps name, time and the file hash');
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
ok((int) cl_db()->query("SELECT COUNT(*) FROM leads WHERE source = 'Print shop'")->fetchColumn() === 1, 'design request became a lead');
ok((int) shop_cfg()['discounts']['TEST10']['uses'] === 1, 'discount use counted');
ok(!shop_check_paid($o), 'checking again does nothing (no double emails)');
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

section('Tick');
$log = shop_tick();
ok(is_array($log), 'tick runs (' . implode('; ', $log) . ')');
ok(shop_summary()['mail'] >= 1, 'delay shows in the SMR Admin summary');

echo "\n$n checks, $fails failed\n";
exec('rm -rf ' . escapeshellarg($tmp));
exit($fails ? 1 : 0);

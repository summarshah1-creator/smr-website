<?php
/* TutorBook shop, embedded Stripe checkout and paid booking. Required from actions.php.
   The same action names run in the browser in demo mode (assets/js/store.js, ShopActions). Prices are always
   worked out again here from the database; nothing the browser sends about money is trusted. All money is pence. */
declare(strict_types=1);
if (!defined('TB_API')) exit;

const SHOP_FEES = [
    'card' => [1.5, 20, 0, 0], 'apple_pay' => [1.5, 20, 0, 0], 'google_pay' => [1.5, 20, 0, 0], 'link' => [1.5, 20, 0, 0],
    'card_premium' => [2.8, 20, 0, 0], 'bacs_debit' => [1.0, 0, 20, 400], 'pay_by_bank' => [0.5, 20, 0, 500],
    'paypal' => [3.1, 40, 0, 0], 'klarna' => [4.99, 35, 0, 0], 'clearpay' => [6.0, 30, 0, 0], 'none' => [0, 0, 0, 0],
];
const SHOP_METHOD_LABELS = ['card' => 'Card', 'apple_pay' => 'Apple Pay', 'google_pay' => 'Google Pay', 'link' => 'Link', 'card_premium' => 'Premium or Amex card', 'bacs_debit' => 'Bacs Direct Debit', 'pay_by_bank' => 'Pay by bank', 'paypal' => 'PayPal', 'klarna' => 'Klarna, Pay in 3', 'clearpay' => 'Clearpay, 4 payments', 'none' => 'Nothing to pay', 'afterpay_clearpay' => 'Clearpay, 4 payments'];
const SHOP_LINE_STATUS = ['new' => 'New', 'in_progress' => 'In progress', 'ready' => 'Ready to collect', 'posted' => 'Posted', 'done' => 'Done', 'cancelled' => 'Cancelled'];
const SHOP_DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function shop_booking_settings(): array {
    $d = ['slotMins' => 30, 'minNoticeHours' => 24, 'maxDaysAhead' => 28, 'cancelHours' => 24, 'holdMins' => 20,
        'week' => ['Mon' => [['16:00', '19:30']], 'Tue' => [['16:00', '19:30']], 'Wed' => [['16:00', '19:30']], 'Thu' => [['16:00', '19:30']], 'Fri' => [['16:00', '18:00']], 'Sat' => [['10:00', '14:00']], 'Sun' => []],
        'blocked' => [], 'reminders' => ['h48' => false, 'h24' => true, 'h2' => true, 'email' => true, 'sms' => false, 'whatsapp' => true],
        'policy' => 'Free to move up to 24 hours before. If you join, the fee comes off your first month.'];
    $b = settings()['booking'] ?? [];
    $out = array_merge($d, is_array($b) ? $b : []);
    $out['week'] = array_merge($d['week'], (array)($b['week'] ?? []));
    $out['reminders'] = array_merge($d['reminders'], (array)($b['reminders'] ?? []));
    return $out;
}
function shop_settings(): array {
    $x = settings()['shop'] ?? [];
    return ['delivery' => array_merge(['collect' => 0, 'post' => 295, 'freeOver' => 4000], (array)($x['delivery'] ?? [])),
        'routing' => array_merge(['stock' => 'office', 'made' => 'office', 'email' => 'auto', 'tutor' => 'tutor'], (array)($x['routing'] ?? [])),
        'defaultAssignee' => array_merge(['office' => null, 'tutor' => null], (array)($x['defaultAssignee'] ?? []))];
}
function shop_fee(?string $method, int $amount): int {
    $f = SHOP_FEES[preg_replace('/^demo_/', '', (string)$method)] ?? SHOP_FEES['card'];
    if ($amount <= 0) return 0;
    $v = (int)round($amount * $f[0] / 100 + $f[1]);
    if ($f[2]) $v = max($v, $f[2]);
    if ($f[3]) $v = min($v, $f[3]);
    return $v;
}
function shop_method_label(?string $m): string { return SHOP_METHOD_LABELS[(string)$m] ?? str_replace('_', ' ', (string)$m); }
function shop_unit_price(array $p, array $opts): int {
    if (($p['kind'] ?? '') === 'voucher') {
        $v = (int)($opts['value'] ?? 0);
        foreach (($p['options'] ?? []) as $o) if (($o['key'] ?? '') === 'value') foreach (($o['values'] ?? []) as $x) if ((int)$x[0] === $v) return $v;
    }
    return (int)($p['price'] ?? 0);
}
function shop_taking(array $b, ?int $now = null): bool {
    $now = $now ?? time(); $s = $b['status'] ?? '';
    return $s === 'confirmed' || $s === 'attended' || ($s === 'held' && strtotime((string)($b['holdUntil'] ?? '')) > $now);
}
/* Day-by-day slots for a service, in the centre's time zone. */
function shop_slots(array $svc, string $from, int $days = 7, ?string $exceptId = null): array {
    $st = shop_booking_settings(); $now = time();
    $mins = (int)($svc['mins'] ?? $st['slotMins']); $step = max(5, (int)$st['slotMins']);
    $taken = [];
    foreach (rows('bookings') as $b) if (($b['id'] ?? '') !== $exceptId && shop_taking($b, $now)) $taken[] = [strtotime($b['start']), strtotime($b['end'])];
    $blocked = array_flip(array_merge((array)$st['blocked'], (array)(settings()['bankHolidays'] ?? [])));
    $earliest = $now + (int)$st['minNoticeHours'] * 3600; $latest = $now + (int)$st['maxDaysAhead'] * 86400;
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) $from = date('Y-m-d');
    $out = [];
    for ($i = 0; $i < min($days, 62); $i++) {
        $day = date('Y-m-d', strtotime("$from +$i day")); $slots = [];
        if (!isset($blocked[$day])) foreach (($st['week'][SHOP_DOW[(int)date('w', strtotime($day))]] ?? []) as $w) {
            $end = strtotime("$day {$w[1]}");
            for ($t = strtotime("$day {$w[0]}"); $t + $mins * 60 <= $end; $t += $step * 60) {
                $e = $t + $mins * 60; $free = true;
                foreach ($taken as [$s2, $e2]) if ($t < $e2 && $e > $s2) { $free = false; break; }
                $slots[] = ['start' => iso($t), 'ok' => $free && $t >= $earliest && $t <= $latest];
            }
        }
        $out[] = ['date' => $day, 'slots' => $slots];
    }
    return $out;
}
function shop_slot_ok(array $svc, string $start, ?string $exceptId = null): bool {
    $t = strtotime($start); if (!$t) return false;
    foreach (shop_slots($svc, date('Y-m-d', $t), 1, $exceptId)[0]['slots'] as $s) if (strtotime($s['start']) === $t && $s['ok']) return true;
    return false;
}
/* Which queue a paid line goes to, who picks it up and its first status. */
function shop_route(array $l, array $o): array {
    $sh = shop_settings();
    if (!empty($l['bookingId']) || ($l['kind'] ?? '') === 'booking') { $b = get('bookings', (string)($l['bookingId'] ?? '')); return ['queue' => 'bookings', 'assignee' => $b['staffId'] ?? null, 'status' => 'new']; }
    if (($l['fulfil'] ?? '') === 'email' || ($l['kind'] ?? '') === 'voucher') return ['queue' => 'auto', 'assignee' => null, 'status' => 'done'];
    if (($l['fulfil'] ?? '') === 'tutor') {
        $subj = ((array)($l['opts'] ?? []))['subject'] ?? null; $t = $subj ? first_where('staff', fn($s) => ($s['role'] ?? '') === 'tutor' && in_array($subj, $s['subjects'] ?? [], true)) : null;
        return ['queue' => 'tutor', 'assignee' => $t['id'] ?? ($sh['defaultAssignee']['tutor'] ?: null), 'status' => 'new'];
    }
    if (($l['fulfil'] ?? '') === 'made') return ['queue' => 'made', 'assignee' => $sh['defaultAssignee']['office'] ?: null, 'status' => 'new'];
    return ['queue' => ($o['delivery'] ?? '') === 'post' ? 'post' : 'office', 'assignee' => $sh['defaultAssignee']['office'] ?: null, 'status' => 'new'];
}
/* Price a basket from the catalogue: items = [{ id, qty, opts }]. */
function shop_quote($items, $delivery, $voucher): array {
    $sh = shop_settings(); $lines = []; $errors = [];
    foreach ((is_array($items) ? array_slice($items, 0, 50) : []) as $it) {
        $p = is_array($it) ? get('products', (string)($it['id'] ?? '')) : null;
        if (!$p || ($p['active'] ?? true) === false) { $errors[] = 'One item is no longer for sale, so it was taken out.'; continue; }
        $qty = max(1, min(20, (int)($it['qty'] ?? 1))); $opts = []; $bad = false;
        foreach (($p['options'] ?? []) as $op) {
            $v = isset($it['opts'][$op['key']]) && is_scalar($it['opts'][$op['key']]) ? trim((string)$it['opts'][$op['key']]) : '';
            if (($op['type'] ?? '') === 'text') $v = mb_substr($v, 0, (int)($op['max'] ?? 80));
            elseif ($v !== '' && !empty($op['values']) && !in_array($v, array_map(fn($x) => (string)$x[0], $op['values']), true)) $v = '';
            if ($v === '' && !empty($op['req'])) { $errors[] = 'Choose ' . mb_strtolower($op['label']) . ' for ' . $p['name'] . '.'; $bad = true; }
            if ($v !== '') $opts[$op['key']] = $v;
        }
        if ($bad) continue;
        $stock = $p['stock'] ?? null;
        if ($stock === 0 || ($p['badge'] ?? '') === 'Coming soon') { $errors[] = $p['name'] . ' is not ready yet.'; continue; }
        if (is_int($stock) && $stock < $qty) { $errors[] = "Only $stock left of {$p['name']}."; continue; }
        $lines[] = ['id' => $p['id'], 'name' => $p['name'], 'qty' => $qty, 'price' => shop_unit_price($p, $opts), 'opts' => (object)$opts, 'kind' => $p['kind'] ?? 'physical', 'fulfil' => $p['fulfil'] ?? (!empty($p['digital']) ? 'email' : 'stock'), 'img' => $p['img'] ?? ''];
    }
    $sub = 0; $goods = 0; $physical = false;
    foreach ($lines as $l) { $sub += $l['price'] * $l['qty']; if ($l['kind'] === 'physical') { $physical = true; $goods += $l['price'] * $l['qty']; } }
    $del = !$physical ? 'none' : ($delivery === 'post' ? 'post' : 'collect');
    $ship = $del === 'post' ? (($sh['delivery']['freeOver'] && $goods >= (int)$sh['delivery']['freeOver']) ? 0 : (int)$sh['delivery']['post']) : 0;
    $disc = 0; $vid = null;
    if (is_string($voucher) && trim($voucher) !== '') {
        $code = strtoupper(trim($voucher));
        $v = first_where('vouchers', fn($x) => strtoupper((string)($x['code'] ?? '')) === $code && empty($x['used']) && empty($x['pending']));
        if (!$v) $errors[] = 'That voucher code is not valid.'; else { $disc = min((int)$v['value'], $sub + $ship); $vid = $v['id']; }
    }
    return ['lines' => $lines, 'subtotal' => $sub, 'delivery' => $del, 'shipping' => $ship, 'discount' => $disc, 'voucherId' => $vid, 'total' => $sub + $ship - $disc, 'errors' => $errors];
}
function shop_number(string $prefix, string $coll, bool $chars = false): string {
    $taken = array_flip(array_map(fn($x) => $x['number'] ?? '', rows($coll)));
    do { $n = $prefix . ($chars ? implode('', array_map(fn() => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[random_int(0, 31)], range(1, 5))) : (string)random_int(10000, 99999)); } while (isset($taken[$n]));
    return $n;
}
function shop_by(): string { $u = me(); return $u['name'] ?? 'Website'; }
function shop_hist(array &$o, string $text, ?string $by = null): void { $o['history'][] = ['at' => iso(), 'by' => $by ?? shop_by(), 'text' => $text]; }
function shop_staff_user(?string $sid): ?array { return $sid ? first_where('users', fn($u) => ($u['staffId'] ?? '') === $sid) : null; }
function shop_staff_name(?string $sid): string { $s = $sid ? get('staff', $sid) : null; return $s['name'] ?? 'nobody'; }
function shop_when(string $iso): string { return date('D j M', strtotime($iso)) . ' at ' . date('H:i', strtotime($iso)); }
function shop_tell(array $o, string $text, string $link = '#/portal/orders', ?string $mail = null): void {
    if (!empty($o['familyId'])) notify_family($o['familyId'], $text, $link); elseif (!empty($o['userId'])) notify_user($o['userId'], $text, $link);
    if ($mail !== null && !empty($o['email'])) send_mail($o['email'], $text, "Hello " . ($o['name'] ?? '') . ",\n\n$mail\n\nTutorBook\n" . TB_APP_URL);
}
function shop_family_for(?array $u, string $email): ?string {
    if ($u && ($u['role'] ?? '') === 'parent' && !empty($u['familyId'])) return $u['familyId'];
    $f = $email ? first_where('families', fn($f) => strtolower((string)($f['email'] ?? '')) === strtolower($email)) : null;
    return $f['id'] ?? null;
}
function shop_remember(string $orderId): void { $_SESSION['myOrders'] = array_slice(array_merge($_SESSION['myOrders'] ?? [], [$orderId]), -20); }
function shop_can_see(array $o): bool {
    $u = me();
    if (in_array($o['id'], $_SESSION['myOrders'] ?? [], true)) return true;
    if (!$u) return false;
    return is_staff($u) || (($o['familyId'] ?? null) && ($o['familyId'] === ($u['familyId'] ?? '-'))) || ($o['userId'] ?? '') === $u['id'];
}

/* Mark an order paid: route its lines, take stock, confirm bookings, make voucher codes, email links. */
function shop_mark_paid(array $o, ?string $method, string $by = 'Stripe'): array {
    if (($o['payStatus'] ?? '') === 'paid') return $o;
    $o['payStatus'] = 'paid'; $o['method'] = $method ?: ($o['method'] ?? 'card'); $o['feeEst'] = shop_fee($o['method'], (int)$o['total']); $o['paidAt'] = iso();
    $mail = []; $codes = [];
    foreach ($o['lines'] as $i => $l) {
        if (($l['status'] ?? '') === 'cancelled') continue;
        $l = array_merge($l, shop_route($l, $o));
        $p = get('products', (string)$l['id']);
        if ($p && is_int($p['stock'] ?? null) && ($l['kind'] ?? '') !== 'booking') { $p['stock'] = max(0, $p['stock'] - (int)$l['qty']); put('products', $p); }
        if (($l['kind'] ?? '') === 'voucher') {
            $l['voucherCodes'] = [];
            for ($k = 0; $k < (int)$l['qty']; $k++) { $code = 'TB' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 6)); put('vouchers', ['code' => $code, 'value' => (int)$l['price'], 'email' => $o['email'], 'from' => $o['name'] ?? '', 'orderId' => $o['id'], 'used' => false]); $l['voucherCodes'][] = $code; $codes[] = $code; }
            $mail[] = 'Gift voucher code' . (count($l['voucherCodes']) > 1 ? 's' : '') . ' (' . money_fmt((int)$l['price']) . '): ' . implode(', ', $l['voucherCodes']);
        } elseif (($l['fulfil'] ?? '') === 'email') {
            $mail[] = $l['name'] . ': ' . (!empty($p['file']) ? TB_APP_URL . '/' . ltrim($p['file'], '/') : 'we will email the file to you shortly');
        } elseif (!empty($l['bookingId']) && ($b = get('bookings', (string)$l['bookingId']))) {
            $b['status'] = 'confirmed'; $b['paid'] = true; unset($b['holdUntil']); shop_hist($b, 'Paid and confirmed', $by); put('bookings', $b);
            $mail[] = $l['name'] . ': ' . shop_when($b['start']) . (($b['mode'] ?? '') === 'online' ? ' (online, we send the video link before)' : ' at the centre') . '. Booking ' . $b['number'] . '.';
            if ($su = shop_staff_user($b['staffId'] ?? null)) notify_user($su['id'], 'New booking: ' . $l['name'] . ', ' . shop_when($b['start']), '#/staff/jobs');
        } else {
            $mail[] = $l['name'] . ' x' . $l['qty'] . ': ' . (($l['fulfil'] ?? '') === 'tutor' ? 'upload the script from your account, a tutor marks it within 5 working days' : (($l['fulfil'] ?? '') === 'made' ? 'made to order, we tell you when it is ready' : (($o['delivery'] ?? '') === 'post' ? 'we post it within 2 working days' : 'we tell you when it is ready to collect')));
        }
        if (($l['queue'] ?? '') === 'tutor' && !empty($l['assignee']) && ($su = shop_staff_user($l['assignee']))) notify_user($su['id'], 'New marking job: ' . $l['name'] . ' (' . $o['number'] . ')', '#/staff/jobs');
        $o['lines'][$i] = $l;
    }
    if (!empty($o['voucherId']) && ($v = get('vouchers', (string)$o['voucherId']))) { $v['used'] = true; put('vouchers', $v); }
    shop_hist($o, 'Paid ' . money_fmt((int)$o['total']) . ' by ' . shop_method_label($o['method']) . ($codes ? '. Voucher codes emailed' : ''), $by);
    $o = put('orders', $o);
    notify_role('admin', 'Order ' . $o['number'] . ' paid: ' . money_fmt((int)$o['total']), '#/admin/orders?o=' . $o['id']);
    shop_tell($o, 'Order ' . $o['number'] . ' confirmed. Thank you.', '#/portal/orders', "Thank you. Your order " . $o['number'] . " is confirmed.\n\n" . implode("\n", $mail) . "\n\nTotal paid: " . money_fmt((int)$o['total']));
    return $o;
}
function shop_release_holds(): int {
    $n = 0;
    foreach (where('bookings', fn($b) => ($b['status'] ?? '') === 'held' && strtotime((string)($b['holdUntil'] ?? '')) <= time()) as $b) {
        $b['status'] = 'cancelled'; shop_hist($b, 'Hold expired', 'System'); put('bookings', $b); $n++;
        $o = get('orders', (string)($b['orderId'] ?? ''));
        if ($o && ($o['payStatus'] ?? '') === 'awaiting') { $o['payStatus'] = 'failed'; foreach ($o['lines'] as $i => $l) if (($l['bookingId'] ?? '') === $b['id']) $o['lines'][$i]['status'] = 'cancelled'; shop_hist($o, 'Hold expired', 'System'); put('orders', $o); }
    }
    return $n;
}
function shop_pick_staff(array $svc, int $s, int $e, ?string $except = null): ?string {
    foreach (($svc['staffIds'] ?? []) as $sid) {
        $busy = first_where('bookings', fn($b) => ($b['id'] ?? '') !== $except && ($b['staffId'] ?? '') === $sid && shop_taking($b) && strtotime($b['start']) < $e && strtotime($b['end']) > $s)
            || first_where('lessons', fn($l) => ($l['tutorId'] ?? '') === $sid && ($l['status'] ?? '') !== 'cancelled' && strtotime($l['start']) < $e && strtotime($l['end']) > $s);
        if (!$busy) return $sid;
    }
    return $svc['staffIds'][0] ?? null;
}
function shop_make_order(array $lines, array $q, string $delivery, $address, string $name, string $email, string $phone): array {
    $u = me();
    $addr = null;
    if ($delivery === 'post') { $a = is_array($address) ? $address : []; $addr = ['line1' => mb_substr(norm($a['line1'] ?? ''), 0, 120), 'line2' => mb_substr(norm($a['line2'] ?? ''), 0, 120), 'town' => mb_substr(norm($a['town'] ?? ''), 0, 80), 'postcode' => strtoupper(mb_substr(norm($a['postcode'] ?? ''), 0, 10))]; }
    $o = ['number' => shop_number('TB-', 'orders'), 'email' => $email, 'name' => $name, 'phone' => $phone, 'familyId' => shop_family_for($u, $email), 'userId' => $u['id'] ?? null,
        'lines' => $lines, 'subtotal' => $q['subtotal'], 'delivery' => $delivery, 'shipping' => $q['shipping'], 'discount' => $q['discount'], 'voucherId' => $q['voucherId'] ?? null, 'total' => $q['total'], 'address' => $addr,
        'payStatus' => 'awaiting', 'history' => [], 'at' => iso()];
    shop_hist($o, 'Order started');
    $o = put('orders', $o);
    shop_remember($o['id']);
    return $o;
}
function shop_trim(array $o): array {
    $bk = null;
    foreach ($o['lines'] as $l) if (!empty($l['bookingId']) && ($b = get('bookings', (string)$l['bookingId']))) { $s = get('services', (string)$b['serviceId']); $bk = ['id' => $b['id'], 'number' => $b['number'], 'start' => $b['start'], 'end' => $b['end'], 'mode' => $b['mode'], 'status' => $b['status'], 'service' => $s['name'] ?? '', 'staff' => !empty($b['staffId']) ? shop_staff_name($b['staffId']) : null]; break; }
    return ['id' => $o['id'], 'number' => $o['number'], 'email' => $o['email'], 'name' => $o['name'] ?? '', 'lines' => array_map(fn($l) => array_intersect_key($l, array_flip(['id', 'name', 'qty', 'price', 'opts', 'kind', 'fulfil', 'queue', 'status', 'tracking', 'bookingId', 'voucherCodes'])), $o['lines']),
        'subtotal' => $o['subtotal'], 'shipping' => $o['shipping'], 'discount' => $o['discount'], 'total' => $o['total'], 'payStatus' => $o['payStatus'], 'method' => $o['method'] ?? null, 'delivery' => $o['delivery'], 'at' => $o['at'], 'booking' => $bk];
}
function shop_need_email($e): string { $e = norm($e); if (!filter_var($e, FILTER_VALIDATE_EMAIL)) fail('Check the email address.'); return $e; }
function shop_stripe_key(): string { $k = keys('stripe')['secret'] ?? ''; if (!$k) fail('Card payments are not set up yet. Please call or message the centre to pay.', 503); return $k; }
/* Until a Stripe key is added in Admin > Settings, checkout runs as a test checkout: the order goes through every step and is marked as a test payment, and no money moves. Turn off with define('TB_TEST_CHECKOUT', false) in config.php. */
function shop_test_mode(): bool { return empty(keys('stripe')['secret']) && (!defined('TB_TEST_CHECKOUT') || TB_TEST_CHECKOUT); }

/* Embedded Stripe Checkout Session for an order. Dynamic payment methods: no payment_method_types. */
function shop_stripe_session(array $o): array {
    $key = shop_stripe_key();
    $items = [];
    if ((int)$o['discount'] > 0) $items[] = ['quantity' => 1, 'price_data' => ['currency' => 'gbp', 'unit_amount' => (int)$o['total'], 'product_data' => ['name' => 'TutorBook order ' . $o['number'] . ' (after voucher)']]];
    else {
        foreach ($o['lines'] as $l) if (($l['status'] ?? '') !== 'cancelled') $items[] = ['quantity' => (int)$l['qty'], 'price_data' => ['currency' => 'gbp', 'unit_amount' => (int)$l['price'], 'product_data' => ['name' => mb_substr($l['name'], 0, 200)]]];
        if ((int)$o['shipping'] > 0) $items[] = ['quantity' => 1, 'price_data' => ['currency' => 'gbp', 'unit_amount' => (int)$o['shipping'], 'product_data' => ['name' => 'Postage']]];
    }
    $body = ['ui_mode' => 'embedded_page', 'mode' => 'payment', 'line_items' => $items,
        'return_url' => TB_APP_URL . '/#/checkout/return?order=' . rawurlencode($o['id']) . '&session_id={CHECKOUT_SESSION_ID}',
        'metadata' => ['kind' => 'order', 'id' => $o['id'], 'number' => $o['number']], 'payment_intent_data' => ['metadata' => ['kind' => 'order', 'id' => $o['id'], 'number' => $o['number']]],
        'customer_email' => $o['email'], 'client_reference_id' => $o['id']];
    if (($o['delivery'] ?? '') === 'post') $body['shipping_address_collection'] = ['allowed_countries' => ['GB']];
    $auth = ['Authorization: Bearer ' . $key];
    $r = http('POST', 'https://api.stripe.com/v1/checkout/sessions', $auth, $body, true);
    if ($r['code'] >= 400 && str_contains($r['raw'], 'ui_mode')) { $body['ui_mode'] = 'embedded'; $r = http('POST', 'https://api.stripe.com/v1/checkout/sessions', $auth, $body, true); }
    if (empty($r['json']['client_secret'])) { error_log('Stripe session: ' . $r['raw']); fail('The payment form could not be opened. Please try again.', 502); }
    $o['stripeSession'] = $r['json']['id']; put('orders', $o);
    return ['clientSecret' => $r['json']['client_secret'], 'publishableKey' => keys('stripe')['publishable'] ?? ''];
}
/* Payment method actually used, from the PaymentIntent's latest charge. */
function shop_pi_method(?string $pi): ?string {
    $key = keys('stripe')['secret'] ?? ''; if (!$pi || !$key) return null;
    $r = http('GET', 'https://api.stripe.com/v1/payment_intents/' . rawurlencode($pi) . '?expand[]=latest_charge', ['Authorization: Bearer ' . $key]);
    $d = $r['json']['latest_charge']['payment_method_details'] ?? null; if (!$d) return null;
    $t = (string)($d['type'] ?? 'card');
    if ($t === 'card') { $w = $d['card']['wallet']['type'] ?? null; if (in_array($w, ['apple_pay', 'google_pay', 'link'], true)) return $w; if (($d['card']['brand'] ?? '') === 'amex') return 'card_premium'; }
    if ($t === 'afterpay_clearpay') return 'clearpay';
    return $t;
}
/* Apply a Checkout Session to its order (webhook and orderStatus both use this). */
function shop_apply_session(array $s, string $event = 'checkout.session.completed'): ?array {
    $m = $s['metadata'] ?? []; if (($m['kind'] ?? '') !== 'order') return null;
    $o = get('orders', (string)($m['id'] ?? '')); if (!$o) return null;
    $method = !empty($s['payment_intent']) ? shop_pi_method(is_array($s['payment_intent']) ? ($s['payment_intent']['id'] ?? null) : (string)$s['payment_intent']) : null;
    if ($event === 'checkout.session.async_payment_failed') {
        if (($o['payStatus'] ?? '') !== 'paid') { $o['payStatus'] = 'failed'; shop_hist($o, 'Payment failed' . ($method ? ' (' . shop_method_label($method) . ')' : ''), 'Stripe'); $o = put('orders', $o); notify_role('admin', 'Payment failed for order ' . $o['number'], '#/admin/orders?o=' . $o['id']); }
        return $o;
    }
    if (($s['payment_status'] ?? '') === 'paid' || ($s['payment_status'] ?? '') === 'no_payment_required') return shop_mark_paid($o, $method, 'Stripe');
    if (($s['status'] ?? '') === 'complete' && ($o['payStatus'] ?? '') === 'awaiting') {
        $o['payStatus'] = 'processing'; if ($method) $o['method'] = $method; $o['feeEst'] = shop_fee($o['method'] ?? 'bacs_debit', (int)$o['total']);
        foreach ($o['lines'] as $l) if (!empty($l['bookingId']) && ($b = get('bookings', (string)$l['bookingId'])) && ($b['status'] ?? '') === 'held') { $b['status'] = 'confirmed'; unset($b['holdUntil']); shop_hist($b, 'Confirmed while the payment clears', 'Stripe'); put('bookings', $b); }
        shop_hist($o, 'Payment started' . ($method ? ' by ' . shop_method_label($method) : '') . '. Waiting for it to clear.', 'Stripe');
        $o = put('orders', $o);
    }
    return $o;
}

/* Booking reminders (24 hours and 2 hours before) and releasing holds that ran out. Used by cron.php and the admin button. */
function shop_wa_number(string $p): string { $d = preg_replace('/\D/', '', $p); return str_starts_with($d, '0') ? '44' . substr($d, 1) : $d; }
function shop_booking_reminders(): array {
    $st = shop_booking_settings(); $now = time(); $sent = 0;
    $released = shop_release_holds();
    $wa = keys('whatsapp');
    foreach (where('bookings', fn($b) => ($b['status'] ?? '') === 'confirmed' && strtotime($b['start']) > $now) as $b) {
        $t = strtotime($b['start']) - $now; $svc = get('services', (string)$b['serviceId']); $name = $svc['name'] ?? 'Booking';
        $k = null;
        if (!empty($st['reminders']['h2']) && $t <= 7200) $k = 'h2';
        elseif (!empty($st['reminders']['h24']) && $t <= 86400) $k = 'h24';
        elseif (!empty($st['reminders']['h48']) && $t <= 172800) $k = 'h48';
        if (!$k || !empty($b['reminders'][$k])) continue;
        $when = (date('Y-m-d', strtotime($b['start'])) === date('Y-m-d') ? 'today' : (date('Y-m-d', strtotime($b['start'])) === date('Y-m-d', strtotime('+1 day')) ? 'tomorrow' : 'on ' . date('D j M', strtotime($b['start'])))) . ' at ' . date('H:i', strtotime($b['start']));
        $text = "Reminder: $name $when" . (($b['mode'] ?? '') === 'online' ? ' (online)' : ' at the centre') . '.';
        $via = ['app'];
        shop_tell($b, $text, '#/portal/orders');
        if (!empty($st['reminders']['email']) && !empty($b['email'])) { send_mail($b['email'], $text, "Hello " . ($b['name'] ?? '') . ",\n\n$text\nBooking " . $b['number'] . ".\n\n" . ($st['policy'] ?? '') . "\nTo move or cancel, sign in at " . TB_APP_URL . "/#/portal/orders or reply to this email.\n\nTutorBook"); $via[] = 'email'; }
        if (!empty($st['reminders']['whatsapp']) && !empty($wa['token']) && !empty($wa['phoneId']) && !empty($b['phone'])) {
            $to = shop_wa_number((string)$b['phone']);
            $msg = !empty($wa['reminderTemplate'])
                ? ['messaging_product' => 'whatsapp', 'to' => $to, 'type' => 'template', 'template' => ['name' => $wa['reminderTemplate'], 'language' => ['code' => 'en_GB'], 'components' => [['type' => 'body', 'parameters' => [['type' => 'text', 'text' => $name], ['type' => 'text', 'text' => $when]]]]]]
                : ['messaging_product' => 'whatsapp', 'to' => $to, 'type' => 'text', 'text' => ['body' => $text]];
            try { $r = http('POST', 'https://graph.facebook.com/v20.0/' . rawurlencode($wa['phoneId']) . '/messages', ['Authorization: Bearer ' . $wa['token']], $msg); if ($r['code'] < 300) $via[] = 'WhatsApp'; else error_log('WhatsApp reminder: ' . $r['raw']); } catch (Throwable $e) { error_log('WhatsApp reminder: ' . $e->getMessage()); }
        }
        $b['reminders'][$k] = iso(); shop_hist($b, ['h2' => '2 hour', 'h24' => '24 hour', 'h48' => '48 hour'][$k] . ' reminder sent (' . implode(', ', $via) . ')', 'System'); put('bookings', $b);
        $sent++;
    }
    return ['sent' => $sent, 'released' => $released];
}

/* ---------------- Actions ---------------- */
$A['shopQuote'] = function ($d) { $q = shop_quote($d['items'] ?? [], $d['delivery'] ?? '', $d['voucher'] ?? ''); unset($q['voucherId']); return $q; };

$A['shopCheckout'] = function ($d) {
    rate_limit('checkout', 30, 3600, 'Too many tries. Please call the centre and we will help.');
    $email = shop_need_email($d['email'] ?? ''); $name = mb_substr(norm($d['name'] ?? ''), 0, 120); if ($name === '') fail('Add your name.');
    $q = shop_quote($d['items'] ?? [], $d['delivery'] ?? '', $d['voucher'] ?? '');
    if ($q['errors']) fail($q['errors'][0]);
    $lines = array_map(fn($l) => $l + ['queue' => null, 'assignee' => null, 'status' => 'new'], $q['lines']);
    $bk = null;
    if (!empty($d['bookingId'])) {
        $bk = get('bookings', (string)$d['bookingId']);
        if (!$bk || ($bk['status'] ?? '') !== 'held' || !shop_taking($bk) || !in_array($bk['orderId'] ?? '', $_SESSION['myOrders'] ?? [], true)) fail('That booking has run out. Please pick the time again.');
        $svc = get('services', (string)$bk['serviceId']);
        $lines[] = ['id' => $svc['id'], 'name' => $svc['name'], 'qty' => 1, 'price' => (int)$svc['price'], 'opts' => (object)[], 'kind' => 'booking', 'fulfil' => 'booking', 'bookingId' => $bk['id'], 'queue' => 'bookings', 'assignee' => $bk['staffId'] ?? null, 'status' => 'new'];
        $q['subtotal'] += (int)$svc['price']; $q['total'] += (int)$svc['price'];
    }
    if (!$lines) fail('Your basket is empty.');
    if ($q['delivery'] === 'post' && (empty($d['address']['line1']) || empty($d['address']['postcode']))) fail('Add the address to post it to.');
    if ($q['total'] > 0 && !shop_test_mode()) shop_stripe_key();
    $o = shop_make_order($lines, $q, $q['delivery'], $d['address'] ?? null, $name, $email, mb_substr(norm($d['phone'] ?? ''), 0, 30));
    if ($bk) {
        $old = get('orders', (string)$bk['orderId']);
        if ($old && ($old['payStatus'] ?? '') === 'awaiting') { $old['payStatus'] = 'failed'; foreach ($old['lines'] as $i => $l) $old['lines'][$i]['status'] = 'cancelled'; shop_hist($old, 'Moved to order ' . $o['number']); put('orders', $old); }
        $bk['orderId'] = $o['id']; put('bookings', $bk);
    }
    if ($o['total'] <= 0) { $o = shop_mark_paid($o, 'none', 'Website'); return ['order' => shop_trim($o), 'paid' => true, 'refresh' => true]; }
    if (shop_test_mode()) return ['order' => shop_trim(get('orders', $o['id'])), 'demo' => true];
    try { $s = shop_stripe_session($o); }
    catch (Throwable $e) { $o = get('orders', $o['id']); $o['payStatus'] = 'failed'; shop_hist($o, 'Payment form did not open'); put('orders', $o); throw $e; }
    return ['order' => shop_trim(get('orders', $o['id'])), 'clientSecret' => $s['clientSecret'], 'publishableKey' => $s['publishableKey']];
};

$A['demoPay'] = function ($d) {
    if (!shop_test_mode()) fail('Test payments are switched off now that card payments are live.', 403);
    $o = get('orders', (string)($d['orderId'] ?? ''));
    if (!$o || !shop_can_see($o)) fail('Order not found.', 404);
    if (($o['payStatus'] ?? '') !== 'awaiting') return ['order' => shop_trim($o)];
    foreach ($o['lines'] as $l) if (!empty($l['bookingId']) && ($b = get('bookings', $l['bookingId'])) && ($b['status'] ?? '') === 'held' && !shop_taking($b)) fail('That booking has run out. Please pick the time again.');
    $m = preg_replace('/[^a-z_]/', '', (string)($d['method'] ?? 'card'));
    $o = shop_mark_paid($o, 'test_' . preg_replace('/^demo_/', '', $m), 'Test checkout');
    return ['order' => shop_trim($o), 'refresh' => true];
};

$A['orderStatus'] = function ($d) {
    $o = get('orders', (string)($d['orderId'] ?? ''));
    if (!$o || !shop_can_see($o)) fail('Order not found.', 404);
    if (!empty($o['stripeSession']) && in_array($o['payStatus'] ?? '', ['awaiting', 'processing'], true) && ($key = keys('stripe')['secret'] ?? '')) {
        $sid = !empty($d['sessionId']) && $d['sessionId'] === $o['stripeSession'] ? (string)$d['sessionId'] : $o['stripeSession'];
        $r = http('GET', 'https://api.stripe.com/v1/checkout/sessions/' . rawurlencode($sid), ['Authorization: Bearer ' . $key]);
        if (($r['json']['status'] ?? '') === 'complete' && (($r['json']['metadata']['id'] ?? '') === $o['id'])) $o = shop_apply_session($r['json']) ?? $o;
    }
    return ['order' => shop_trim($o)];
};

$A['bookingSlots'] = function ($d) {
    $svc = get('services', (string)($d['serviceId'] ?? '')); if (!$svc || ($svc['active'] ?? true) === false) fail('Service not found.', 404);
    shop_release_holds();
    return ['days' => shop_slots($svc, (string)($d['from'] ?? date('Y-m-d')), max(1, min(31, (int)($d['days'] ?? 7))))];
};

$A['bookingHold'] = function ($d) {
    rate_limit('checkout', 30, 3600, 'Too many tries. Please call the centre and we will help.');
    $email = shop_need_email($d['email'] ?? ''); $name = mb_substr(norm($d['name'] ?? ''), 0, 120); if ($name === '') fail('Add your name.');
    $svc = get('services', (string)($d['serviceId'] ?? '')); if (!$svc || ($svc['active'] ?? true) === false) fail('That service is not available.');
    if ((int)$svc['price'] > 0 && !shop_test_mode()) shop_stripe_key();
    shop_release_holds();
    $start = (string)($d['start'] ?? ''); if (!shop_slot_ok($svc, $start)) fail('Sorry, that time has just gone. Please pick another.', 409);
    $st = shop_booking_settings(); $u = me();
    $s0 = strtotime($start); $e0 = $s0 + (int)$svc['mins'] * 60;
    $mode = ($svc['mode'] ?? 'either') === 'either' ? ((($d['mode'] ?? '') === 'online') ? 'online' : 'centre') : $svc['mode'];
    $clip = fn($k, $n = 120) => mb_substr(norm($d[$k] ?? ''), 0, $n);
    $b = ['number' => shop_number('B-', 'bookings', true), 'serviceId' => $svc['id'], 'start' => iso($s0), 'end' => iso($e0), 'mode' => $mode, 'staffId' => shop_pick_staff($svc, $s0, $e0), 'familyId' => shop_family_for($u, $email), 'userId' => $u['id'] ?? null,
        'name' => $name, 'email' => $email, 'phone' => $clip('phone', 30), 'child' => $clip('child'), 'year' => $clip('year', 30), 'subject' => $clip('subject', 60), 'notes' => $clip('notes', 2000),
        'status' => 'held', 'paid' => false, 'holdUntil' => iso(time() + (int)$st['holdMins'] * 60), 'reminders' => (object)[], 'history' => []];
    shop_hist($b, 'Time held while paying');
    $b = put('bookings', $b);
    $line = ['id' => $svc['id'], 'name' => $svc['name'], 'qty' => 1, 'price' => (int)$svc['price'], 'opts' => (object)[], 'kind' => 'booking', 'fulfil' => 'booking', 'bookingId' => $b['id'], 'queue' => 'bookings', 'assignee' => $b['staffId'], 'status' => 'new'];
    $o = shop_make_order([$line], ['subtotal' => (int)$svc['price'], 'shipping' => 0, 'discount' => 0, 'total' => (int)$svc['price']], 'none', null, $name, $email, $b['phone']);
    $b['orderId'] = $o['id']; $b = put('bookings', $b);
    notify_role('admin', 'New booking held: ' . $svc['name'] . ', ' . shop_when($b['start']), '#/admin/bookings');
    if ((int)$o['total'] <= 0) { $o = shop_mark_paid($o, 'none', 'Website'); return ['booking' => get('bookings', $b['id']), 'order' => shop_trim($o), 'paid' => true, 'refresh' => true]; }
    if (shop_test_mode()) return ['booking' => $b, 'order' => shop_trim(get('orders', $o['id'])), 'demo' => true];
    try { $s = shop_stripe_session($o); }
    catch (Throwable $e) { $b['status'] = 'cancelled'; shop_hist($b, 'Payment form did not open, time released'); put('bookings', $b); $o = get('orders', $o['id']); $o['payStatus'] = 'failed'; $o['lines'][0]['status'] = 'cancelled'; put('orders', $o); throw $e; }
    return ['booking' => $b, 'order' => shop_trim(get('orders', $o['id'])), 'clientSecret' => $s['clientSecret'], 'publishableKey' => $s['publishableKey']];
};

$A['bookingChange'] = function ($d) {
    $u = need('any'); $b = get('bookings', (string)($d['id'] ?? '')); if (!$b) fail('Booking not found.', 404);
    $mgr = has_perm($u, 'bookings'); $mine = (!empty($b['familyId']) && $b['familyId'] === ($u['familyId'] ?? '-')) || ($b['userId'] ?? '') === $u['id'];
    if (!$mgr && !$mine) fail('That booking is not yours.', 403);
    $st = shop_booking_settings();
    if (!$mgr && (!in_array($b['status'], ['held', 'confirmed'], true) || strtotime($b['start']) - time() < (int)$st['cancelHours'] * 3600)) fail('Bookings can only be changed online up to ' . $st['cancelHours'] . ' hours before. Please call or message the centre.');
    $svc = get('services', (string)$b['serviceId']) ?? ['name' => 'Booking', 'mins' => 30, 'price' => 0];
    $o = get('orders', (string)($b['orderId'] ?? ''));
    $action = (string)($d['action'] ?? '');
    if ($action === 'cancel') {
        $was = $b['status']; $b['status'] = 'cancelled'; shop_hist($b, 'Cancelled'); put('bookings', $b);
        if ($o) {
            $amt = (int)$svc['price'];
            foreach ($o['lines'] as $i => $l) if (($l['bookingId'] ?? '') === $b['id']) { $o['lines'][$i]['status'] = 'cancelled'; $amt = (int)$l['price']; }
            if (($o['payStatus'] ?? '') === 'paid') {
                $fam = !empty($b['familyId']) ? get('families', $b['familyId']) : null;
                if ($fam && ($d['credit'] ?? true) !== false && $amt > 0) { $fam['credit'] = (int)($fam['credit'] ?? 0) + $amt; put('families', $fam); shop_hist($o, 'Booking ' . $b['number'] . ' cancelled. ' . money_fmt($amt) . ' added to the family account as credit.'); }
                else shop_hist($o, 'Booking ' . $b['number'] . ' cancelled.' . ($amt > 0 ? ' Refund or credit to be sorted by the office.' : ''));
            } elseif (($o['payStatus'] ?? '') === 'awaiting') { $o['payStatus'] = 'failed'; shop_hist($o, 'Booking cancelled before payment'); }
            put('orders', $o);
        }
        if ($was !== 'held') notify_role('admin', 'Booking ' . $b['number'] . ' cancelled: ' . $svc['name'] . ', ' . shop_when($b['start']), '#/admin/bookings');
        if ($su = shop_staff_user($b['staffId'] ?? null)) notify_user($su['id'], 'Booking cancelled: ' . $svc['name'] . ', ' . shop_when($b['start']), '#/staff/jobs');
        if (!$mine) shop_tell($b, 'Your ' . $svc['name'] . ' on ' . shop_when($b['start']) . ' has been cancelled.', '#/portal/orders', 'Your ' . $svc['name'] . ' on ' . shop_when($b['start']) . ' has been cancelled. Call or reply to this email if that is a surprise.');
    } elseif ($action === 'reschedule') {
        $start = (string)($d['start'] ?? ''); if (!shop_slot_ok($svc, $start, $b['id'])) fail('Sorry, that time is not free. Please pick another.', 409);
        $s0 = strtotime($start); $e0 = $s0 + (int)$svc['mins'] * 60;
        shop_hist($b, 'Moved from ' . shop_when($b['start']) . ' to ' . shop_when(iso($s0)));
        $b['start'] = iso($s0); $b['end'] = iso($e0); $b['reminders'] = (object)[];
        if (!empty($b['staffId']) && first_where('bookings', fn($x) => $x['id'] !== $b['id'] && ($x['staffId'] ?? '') === $b['staffId'] && shop_taking($x) && strtotime($x['start']) < $e0 && strtotime($x['end']) > $s0)) $b['staffId'] = shop_pick_staff($svc, $s0, $e0, $b['id']);
        put('bookings', $b);
        notify_role('admin', 'Booking ' . $b['number'] . ' moved to ' . shop_when($b['start']), '#/admin/bookings');
        if ($su = shop_staff_user($b['staffId'] ?? null)) notify_user($su['id'], 'Booking moved: ' . $svc['name'] . ', now ' . shop_when($b['start']), '#/staff/jobs');
        shop_tell($b, 'Your ' . $svc['name'] . ' is now ' . shop_when($b['start']) . '.', '#/portal/orders', 'Your ' . $svc['name'] . ' is now ' . shop_when($b['start']) . '. Booking ' . $b['number'] . '.');
    } else fail('Unknown change.');
    return ['booking' => get('bookings', $b['id']), 'refresh' => true];
};

$A['orderUpdate'] = function ($d) {
    $u = need('staff'); $o = get('orders', (string)($d['id'] ?? '')); if (!$o) fail('Order not found.', 404);
    $mgr = has_perm($u, 'shop'); $mine = $u['staffId'] ?? '-';
    $has = isset($d['line']) && $d['line'] !== '' && $d['line'] !== null; $i = $has ? (int)$d['line'] : -1;
    if ($has && !isset($o['lines'][$i])) fail('Line not found.', 404);
    if (!$mgr && (!$has || !(($o['lines'][$i]['queue'] ?? '') === 'tutor' || ($o['lines'][$i]['assignee'] ?? '') === $mine))) fail('Only managers can change that.', 403);
    if (!$mgr && array_key_exists('assignee', $d) && $d['assignee'] !== $mine) fail('You can only take jobs for yourself.', 403);
    $note = mb_substr(norm($d['note'] ?? ''), 0, 2000);
    if ($has) {
        $l = $o['lines'][$i];
        if (!empty($d['status']) && $d['status'] !== ($l['status'] ?? '')) {
            if (!isset(SHOP_LINE_STATUS[$d['status']])) fail('Unknown status.');
            $l['status'] = $d['status']; shop_hist($o, $l['name'] . ': ' . mb_strtolower(SHOP_LINE_STATUS[$d['status']]));
            $tr = norm($d['tracking'] ?? ($l['tracking'] ?? ''));
            if ($d['status'] === 'ready') shop_tell($o, 'Ready to collect: ' . $l['name'] . ' (' . $o['number'] . ')', '#/portal/orders', $l['name'] . ' is ready to collect from the centre. Order ' . $o['number'] . '.');
            if ($d['status'] === 'posted') shop_tell($o, 'On its way: ' . $l['name'] . ' (' . $o['number'] . ')', '#/portal/orders', $l['name'] . ' is on its way.' . ($tr ? " Tracking: $tr" : '') . ' Order ' . $o['number'] . '.');
            if ($d['status'] === 'done' && ($l['queue'] ?? '') === 'tutor') shop_tell($o, 'Marking done: ' . $l['name'] . ' (' . $o['number'] . ')', '#/portal/orders', 'Your ' . mb_strtolower($l['name']) . ' has been marked.' . ($note ? "\n\n$note" : ''));
        }
        if (array_key_exists('assignee', $d) && ($d['assignee'] ?: null) !== ($l['assignee'] ?? null)) {
            $l['assignee'] = $d['assignee'] ?: null; shop_hist($o, $l['name'] . ': given to ' . shop_staff_name($l['assignee']));
            if ($l['assignee'] && $l['assignee'] !== $mine && ($su = shop_staff_user($l['assignee']))) notify_user($su['id'], 'New job: ' . $l['name'] . ' (' . $o['number'] . ')', '#/staff/jobs');
        }
        if (array_key_exists('tracking', $d) && norm($d['tracking']) !== ($l['tracking'] ?? '')) { $l['tracking'] = mb_substr(norm($d['tracking']), 0, 60); shop_hist($o, $l['name'] . ': tracking ' . ($l['tracking'] ?: 'removed')); }
        if ($note) { $l['note'] = $note; shop_hist($o, $l['name'] . ': ' . $note); }
        $o['lines'][$i] = $l;
    } elseif ($note) shop_hist($o, $note);
    return ['order' => put('orders', $o), 'refresh' => true];
};

$A['bookingUpdate'] = function ($d) {
    $u = need('staff'); $b = get('bookings', (string)($d['id'] ?? '')); if (!$b) fail('Booking not found.', 404);
    $mgr = has_perm($u, 'bookings'); $mine = $u['staffId'] ?? '-';
    if (!$mgr && !empty($b['staffId']) && $b['staffId'] !== $mine) fail('That booking is with someone else.', 403);
    if (!$mgr && array_key_exists('staffId', $d) && $d['staffId'] !== $mine) fail('Only managers can give bookings to others.', 403);
    $labels = ['confirmed' => 'confirmed', 'attended' => 'attended', 'no_show' => 'no show'];
    $o = get('orders', (string)($b['orderId'] ?? ''));
    if (!empty($d['status']) && $d['status'] !== $b['status']) {
        if (!isset($labels[$d['status']])) fail('Unknown status.');
        $b['status'] = $d['status']; shop_hist($b, 'Marked ' . $labels[$d['status']]);
        if ($o) foreach ($o['lines'] as $i => $l) if (($l['bookingId'] ?? '') === $b['id']) $o['lines'][$i]['status'] = $d['status'] === 'confirmed' ? 'new' : 'done';
    }
    if (array_key_exists('staffId', $d) && ($d['staffId'] ?: null) !== ($b['staffId'] ?? null)) {
        $b['staffId'] = $d['staffId'] ?: null; shop_hist($b, 'Given to ' . shop_staff_name($b['staffId']));
        if ($o) foreach ($o['lines'] as $i => $l) if (($l['bookingId'] ?? '') === $b['id']) $o['lines'][$i]['assignee'] = $b['staffId'];
        if ($b['staffId'] && $b['staffId'] !== $mine && ($su = shop_staff_user($b['staffId']))) notify_user($su['id'], 'New booking: ' . shop_when($b['start']), '#/staff/jobs');
    }
    $note = mb_substr(norm($d['note'] ?? ''), 0, 4000); if ($note) { $b['outcome'] = $note; shop_hist($b, $note); }
    if ($o) put('orders', $o);
    return ['booking' => put('bookings', $b), 'refresh' => true];
};

$A['refundOrder'] = function ($d) {
    $u = need_perm('billing'); $o = get('orders', (string)($d['id'] ?? '')); if (!$o) fail('Order not found.', 404);
    if (!in_array($o['payStatus'] ?? '', ['paid', 'part_refunded'], true)) fail('Only paid orders can be refunded.');
    $left = (int)$o['total'] - (int)($o['refunded'] ?? 0); $amt = (int)round((float)($d['amount'] ?? 0));
    if ($amt <= 0 || $amt > $left) fail('Refund between 1p and ' . money_fmt($left) . '.');
    $reason = mb_substr(norm($d['reason'] ?? ''), 0, 200); $ref = null;
    if (!empty($o['stripeSession'])) {
        $key = shop_stripe_key(); $auth = ['Authorization: Bearer ' . $key];
        $s = http('GET', 'https://api.stripe.com/v1/checkout/sessions/' . rawurlencode($o['stripeSession']), $auth);
        $pi = $s['json']['payment_intent'] ?? null; if (is_array($pi)) $pi = $pi['id'] ?? null;
        if (!$pi) fail('Stripe has no payment for this order yet.', 409);
        $r = http('POST', 'https://api.stripe.com/v1/refunds', $auth + [1 => 'Idempotency-Key: ' . hash('sha256', $o['id'] . '|' . ($o['refunded'] ?? 0) . '|' . $amt)], ['payment_intent' => $pi, 'amount' => $amt, 'metadata' => ['orderId' => $o['id'], 'reason' => $reason, 'by' => $u['name'] ?? '']], true);
        if ($r['code'] >= 300 || empty($r['json']['id'])) { error_log('Stripe refund: ' . $r['raw']); fail('Stripe did not accept the refund: ' . ($r['json']['error']['message'] ?? 'try again'), 502); }
        $ref = $r['json']['id'];
    }
    $o['refunded'] = (int)($o['refunded'] ?? 0) + $amt; $o['payStatus'] = $o['refunded'] >= (int)$o['total'] ? 'refunded' : 'part_refunded';
    shop_hist($o, 'Refunded ' . money_fmt($amt) . ($reason ? ": $reason" : '') . ($ref ? " (Stripe $ref)" : ' (recorded only, no Stripe payment)'));
    $o = put('orders', $o);
    shop_tell($o, 'Refund of ' . money_fmt($amt) . ' on order ' . $o['number'], '#/portal/orders', 'We have refunded ' . money_fmt($amt) . ' on order ' . $o['number'] . '. It can take 5 to 10 days to reach your account.');
    return ['order' => $o, 'refresh' => true];
};

$A['runBookingReminders'] = function ($d) {
    need_perm('bookings'); $r = shop_booking_reminders();
    $s = settings(); $s['reminderLog'] = array_slice(array_merge($s['reminderLog'] ?? [], [['at' => iso(), 'text' => "Booking reminders: {$r['sent']} sent, {$r['released']} expired holds released"]]), -50); put('settings', $s);
    return $r + ['refresh' => true];
};

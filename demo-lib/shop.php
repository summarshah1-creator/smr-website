<?php
/* SMR print shop (/shop/): orders, prices checked on the server, Stripe Checkout, artwork uploads,
   the free spelling & grammar check, customer emails, invoices, supplier orders and the supplier inbox.
   Customers never set a price: every total is worked out here again from shop/data/*.json.
   Money is kept in pence; supplier costs in the data files are pounds inc VAT (SMR's real cost).
   Times are unix seconds, Europe/London. Checkout stays locked until the owner sets a markup in SMR Admin → Shop. */
if (!defined('SMR_DEMO')) { http_response_code(404); exit; }
require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/push.php';
require_once __DIR__ . '/mail.php';
require_once __DIR__ . '/proofs.php';   // PROOF_STATEMENT / PROOF_CHECKS: the one sign-off wording, checked here on the server

const SHOP_DATA = SITE_ROOT . '/shop/data';
const SHOP_UP_MAX = 200 * 1024 * 1024;        // one artwork file
const SHOP_CHUNK = 2 * 1024 * 1024;
const SHOP_UP_IP_HOUR = 1024 * 1024 * 1024;   // unordered uploads per visitor per hour (1 GB)
const SHOP_UP_TOTAL = 6 * 1024 * 1024 * 1024;  // unordered uploads held at once, everyone together (6 GB)
const SHOP_SUPPLIERS = [
    'IP' => ['name' => 'instantprint', 'site' => 'https://www.instantprint.co.uk', 'domains' => ['instantprint.co.uk']],
    'SP' => ['name' => 'Solopress', 'site' => 'https://www.solopress.com', 'domains' => ['solopress.com']],
    'CPO' => ['name' => 'Cheapest Print Online', 'site' => 'https://www.cheapestprintonline.co.uk', 'domains' => ['cheapestprintonline.co.uk']],
    'BP' => ['name' => 'Banana Print', 'site' => 'https://www.banana-print.co.uk', 'domains' => ['banana-print.co.uk']],
    'VB' => ['name' => 'Vinyl Banners Printing', 'site' => 'https://vinylbannersprinting.co.uk', 'domains' => ['vinylbannersprinting.co.uk']],
    'EE' => ['name' => 'Elegant Event Essentials', 'site' => 'https://www.eleganteventessentials.co.uk', 'domains' => ['eleganteventessentials.co.uk']],
    'VP' => ['name' => 'Vistaprint', 'site' => 'https://www.vistaprint.co.uk', 'domains' => ['vistaprint.co.uk', 'vistaprint.com']],
    'WPL' => ['name' => 'We Print Lanyards', 'site' => 'https://www.weprintlanyards.com', 'domains' => ['weprintlanyards.com']],
];
/* What SMR pays each supplier for delivery (pounds inc VAT). Same as shop/config.js; editable in SMR Admin → Shop → Settings. */
/* bundle = the supplier charges once per order (confirmed from its own published wording); otherwise every item is costed with its own charge.
   together = everything from that supplier in one order ships as one parcel, on the slowest item's date. See .github/tools/shop-docs/DELIVERY-RULES.md. */
const SHOP_DELIVERY = [
    'IP' => ['name' => 'instantprint', 'fee' => 5.99, 'freeOverExVat' => 75, 'bundle' => false],
    'SP' => ['name' => 'Solopress', 'fee' => 0, 'bundle' => false],
    'CPO' => ['name' => 'Cheapest Print Online', 'fee' => 0, 'bundle' => false],   // 1 Dec: no longer forced to one turnaround/parcel: each line keeps the speed and price the customer chose (placed as separate orders if needed)
    'BP' => ['name' => 'Banana Print', 'fee' => 4.95, 'bundle' => true, 'together' => true],
    'EE' => ['name' => 'Elegant Event Essentials', 'fee' => 5, 'freeOverIncVat' => 100, 'bundle' => true, 'together' => true],
    'VB' => ['name' => 'Vinyl Banners Printing', 'fee' => 14.99, 'bundle' => false],   // £9.99 / £14.99 next day from their page data; owner to confirm
    'VP' => ['name' => 'Vistaprint', 'fee' => 5.99, 'freeOverIncVat' => 55, 'bundle' => false],   // standard delivery (vistaprint.co.uk/delivery, 30 Nov): £5.99, free from £55 inc VAT; 6 business days, order by 8pm; per order or per item not confirmed: costed per item
    'WPL' => ['name' => 'We Print Lanyards', 'fee' => 0, 'bundle' => false],   // lanyards & ID (owner 1 Dec): their delivery by quantity (inc VAT £3.67 / £5.48 / £10.37 / £15.25) is already inside every price, so 0 here
];
const SHOP_HOL = ['2026-12-25', '2026-12-28', '2027-01-01', '2027-04-02', '2027-04-05', '2027-05-03', '2027-05-31', '2027-08-30', '2027-12-27', '2027-12-28'];
/* Mainland UK only for now (owner 30 Nov): Northern Ireland, Highlands & Islands, Isle of Man, Channel Islands, Scilly. */
const SHOP_BLOCK_PC = '/^(BT|HS|ZE|KW|IV|IM|GY|JE)\d|^PA(2\d|3\d|4[0-9]|6\d|7[0-8])\b|^PH(1[7-9]|2[0-6]|3\d|4[0-4]|49|50)\b|^KA2[78]\b|^TR2[1-5]\b/';
const SHOP_LINE_ST = ['art' => 'Waiting for artwork', 'proof' => 'Waiting for proof approval', 'design' => 'Design in progress', 'to_place' => 'To place with supplier',
    'placed' => 'Placed with supplier', 'printing' => 'Printing', 'dispatched' => 'Dispatched', 'delivered' => 'Delivered', 'issue' => 'Problem', 'cancelled' => 'Cancelled'];
const SHOP_ORDER_ST = ['pending' => 'Waiting for payment', 'check' => 'Payment being checked', 'paid' => 'Paid', 'done' => 'Completed', 'cancelled' => 'Cancelled', 'refunded' => 'Refunded'];

/* ---------------- proof sign-off (owner rule 30 Nov) ----------------
   Nothing goes to print until the customer has reviewed a proof and signed it off with the PROOF_STATEMENT wording:
   either at checkout (the instant proof) or later on a /p/<token> proof from SMR Admin → Proofs, which is linked to the
   order line (proof_sets.shop_line) and moves the line on by itself once every item in it is signed off. */
const SHOP_PRINT_ST = ['to_place', 'placed', 'printing', 'dispatched', 'delivered'];
// signed off = a sign-off the server itself checked: the exact PROOF_STATEMENT, every PROOF_CHECKS ticked, a full name, and either
// the /p/ proof page (via smr-proof) or a checkout approval whose fingerprint matched the uploaded files (verified)
function shop_line_signed(array $l): bool { $p = json_decode((string) ($l['proof'] ?? ''), true) ?: [];
    return ($p['status'] ?? '') === 'approved' && trim((string) ($p['by'] ?? '')) !== '' && ($p['statement'] ?? '') === PROOF_STATEMENT
        && ($p['checks'] ?? null) === PROOF_CHECKS && (($p['via'] ?? '') === 'smr-proof' || !empty($p['verified'])); }
/* sha256 of the uploaded files joined in order (what the browser's proof fingerprints), or '' if any is missing or already used */
function shop_uploads_sha(array $ids): string {
    if (!$ids) return '';
    $h = hash_init('sha256');
    foreach (array_slice($ids, 0, 10) as $id) { $u = shop_upload((string) $id);
        if (!$u || !(int) $u['done'] || (int) $u['order_id'] || !is_file((string) $u['path'])) return '';
        hash_update_file($h, (string) $u['path']); }
    return hash_final($h);
}
/* A checkout approval, checked by the server: the exact wording, every check, a full name, and the fingerprint of the files it was shown for. */
function shop_signoff_ok(array $pr, array $uploads): string {
    $by = trim((string) ($pr['by'] ?? ''));
    if (mb_strlen($by) < 3 || !preg_match('/\S\s+\S/', $by)) return 'Please type your full name on the proof sign-off.';
    if (($pr['statement'] ?? '') !== PROOF_STATEMENT || ($pr['checks'] ?? null) !== PROOF_CHECKS) return 'Please tick every check on the proof and approve it again.';
    $sha = shop_uploads_sha($uploads);
    if ($sha === '' || !hash_equals($sha, strtolower((string) ($pr['hash'] ?? '')))) return 'Your proof doesn\'t match the file we received. Please open the proof and approve it again.';
    return '';
}
// called by proofs/api.php after a client signs off a proof set that belongs to a shop line
function shop_proof_signed(array $set, string $name, string $hash): void {
    $lid = (int) ($set['shop_line'] ?? 0); if (!$lid) return;
    $st = shop_db()->prepare('SELECT * FROM shop_lines WHERE id = ?'); $st->execute([$lid]); $l = $st->fetch(); if (!$l) return;
    foreach (proof_items((int) $set['id']) as $it) if ($it['status'] !== 'approved') return;   // wait for every item
    $now = now();
    $proof = ['status' => 'approved', 'by' => mb_substr($name, 0, 80), 'at' => date('c', $now), 'hash' => $hash, 'checks' => PROOF_CHECKS, 'statement' => PROOF_STATEMENT,
        'via' => 'smr-proof', 'proof_set' => $set['token'], 'files_sha256' => array_filter(explode(',', (string) $l['art_hash'])), 'received' => $now];
    $to = in_array($l['status'], ['art', 'proof', 'design'], true) ? 'to_place' : $l['status'];
    // the delivery date counts from approval: approved after our deadline = the next date (the order waits, nothing is cancelled)
    $mv = shop_approval_move($l, $now); shop_kv_set('aphold-' . $lid, '');
    shop_db()->prepare('UPDATE shop_lines SET proof = ?, status = ?, arrive = ?, deadline = ?, updated = ? WHERE id = ?')->execute([json_encode($proof), $to, $mv['arrive'], $mv['deadline'], $now, $lid]);
    shop_ev((int) $l['order_id'], $l['name'] . ': proof signed off by ' . $proof['by'] . ' (ref ' . strtoupper(substr($hash, 0, 10)) . ')', $lid, 'customer');
    if ($mv['moved']) shop_ev((int) $l['order_id'], $l['name'] . ': approved after the ' . date('H:i D j M', (int) $l['deadline']) . ' deadline, so delivery moved from ' . shop_fdate((string) $l['arrive']) . ' to ' . shop_fdate($mv['arrive']), $lid);
}

/* May proofs/api.php email the sign-off confirmation for this proof set? Shop orders follow the "email customers" switch. */
function shop_proof_mail_ok(array $set): bool { return !(int) ($set['shop_line'] ?? 0) || (int) shop_cfg()['email_customers']; }

/* What approving a saved line at $now means for its date: the arrival it gets now and the deadline that goes with it.
   Approving by the line's deadline keeps its date; later moves it on (never earlier than the date already promised). */
function shop_approval_move(array $l, int $now = 0): array {
    $now = $now ?: now(); $old = (string) $l['arrive'];
    if ((int) $l['deadline'] && $now < (int) $l['deadline']) return ['arrive' => $old, 'deadline' => (int) $l['deadline'], 'moved' => false, 'was' => $old];
    $w = shop_line_when($l, $now);
    if ($old !== '' && $w['key'] <= $old) return ['arrive' => $old, 'deadline' => $w['deadline'], 'moved' => false, 'was' => $old];   // the old deadline has passed: the next one that still keeps the date, never a time already gone
    return ['arrive' => $w['key'], 'deadline' => $w['deadline'], 'moved' => $old !== '', 'was' => $old];
}

/* For the customer's proof page (/p/<token>) of a shop line: the plain-words date note shown before they approve. */
function shop_fwhen(int $t, int $now = 0): string {
    $now = $now ?: now(); $d = (int) round((strtotime(date('Y-m-d', $t)) - strtotime(date('Y-m-d', $now))) / 86400);
    return date('g:ia', $t) . ' ' . ($d === 0 ? 'today' : ($d === 1 ? 'tomorrow' : 'on ' . date('l j F', $t)));
}
function shop_approval_note(array $l, int $now = 0): array {
    $now = $now ?: now();
    if (!in_array($l['status'], ['art', 'proof', 'design'], true)) return [];
    $mv = shop_approval_move($l, $now);
    if ($mv['moved']) return ['moved' => true, 'text' => 'The approval time for ' . shop_fdate($mv['was']) . ' has passed, so if you approve now your order arrives on ' . shop_fdate($mv['arrive']) . '. Your order waits for you: nothing is cancelled.'];
    $left = (int) $mv['deadline'] - $now;
    return ['moved' => false, 'deadline' => (int) $mv['deadline'], 'arrive' => $mv['arrive'], 'text' => 'Approve by ' . shop_fwhen((int) $mv['deadline'], $now) . ' to keep delivery on ' . shop_fdate($mv['arrive']) . '.'
        . ($left > 0 && $left < 7200 ? ' Approve within ' . (floor($left / 3600) ? floor($left / 3600) . 'h ' : '') . floor(($left % 3600) / 60) . 'm for delivery ' . date('D j M', strtotime($mv['arrive'])) . '.' : '')];
}

/* ---------------- database ---------------- */
function shop_db(): PDO {
    static $done = false;
    $pdo = db();
    if ($done) return $pdo;
    $done = true;
    $pdo->exec("CREATE TABLE IF NOT EXISTS shop_orders (id INTEGER PRIMARY KEY, no TEXT UNIQUE, token TEXT UNIQUE NOT NULL, status TEXT DEFAULT 'pending',
        first TEXT DEFAULT '', last TEXT DEFAULT '', email TEXT DEFAULT '', phone TEXT DEFAULT '', company TEXT DEFAULT '', deliver TEXT DEFAULT '{}', bill TEXT DEFAULT '{}', po TEXT DEFAULT '',
        dnotes TEXT DEFAULT '', updates_ok INTEGER DEFAULT 0, items INTEGER DEFAULT 0, delivery INTEGER DEFAULT 0, discount INTEGER DEFAULT 0, disc_code TEXT DEFAULT '', total INTEGER DEFAULT 0,
        cost INTEGER DEFAULT 0, sup_delivery INTEGER DEFAULT 0, markup TEXT DEFAULT '', stripe_sess TEXT DEFAULT '', stripe_pi TEXT DEFAULT '', paid_at INTEGER DEFAULT 0, refunded INTEGER DEFAULT 0,
        invoice_id INTEGER DEFAULT 0, ip TEXT DEFAULT '', notes TEXT DEFAULT '', views INTEGER DEFAULT 0, created INTEGER, updated INTEGER)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS shop_lines (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL, n INTEGER DEFAULT 1, pid TEXT NOT NULL, name TEXT DEFAULT '', sel TEXT DEFAULT '{}',
        spec TEXT DEFAULT '', qty INTEGER DEFAULT 0, supplier TEXT DEFAULT '', price_id TEXT DEFAULT '', days INTEGER DEFAULT 0, cutoff REAL DEFAULT 0, cost INTEGER DEFAULT 0, sell INTEGER DEFAULT 0,
        arrive TEXT DEFAULT '', deadline INTEGER DEFAULT 0, new_arrive TEXT DEFAULT '', art_mode TEXT DEFAULT 'upload', files TEXT DEFAULT '[]', art_hash TEXT DEFAULT '', proof TEXT DEFAULT '{}',
        brief TEXT DEFAULT '{}', status TEXT DEFAULT 'to_place', sup_no TEXT DEFAULT '', sup_at INTEGER DEFAULT 0, sup_paid INTEGER DEFAULT 0, tracking TEXT DEFAULT '', notes TEXT DEFAULT '', updated INTEGER)");
    $pdo->exec("CREATE INDEX IF NOT EXISTS shop_lines_o ON shop_lines(order_id)");
    // the print file made from the approved proof (exact size + bleed), uploaded to the supplier instead of the customer's original
    if (!in_array('print_file', array_column($pdo->query('PRAGMA table_info(shop_lines)')->fetchAll(), 'name'), true)) $pdo->exec("ALTER TABLE shop_lines ADD COLUMN print_file TEXT DEFAULT '{}'");
    $pdo->exec("CREATE TABLE IF NOT EXISTS shop_events (id INTEGER PRIMARY KEY, order_id INTEGER, line_id INTEGER DEFAULT 0, at INTEGER, what TEXT, who TEXT DEFAULT 'system')");
    $pdo->exec("CREATE INDEX IF NOT EXISTS shop_events_o ON shop_events(order_id)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS shop_issues (id INTEGER PRIMARY KEY, order_id INTEGER, line_id INTEGER DEFAULT 0, at INTEGER, kind TEXT DEFAULT 'other', note TEXT DEFAULT '',
        photos TEXT DEFAULT '[]', status TEXT DEFAULT 'open', outcome TEXT DEFAULT '', closed_at INTEGER DEFAULT 0)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS shop_uploads (id TEXT PRIMARY KEY, created INTEGER, ip TEXT DEFAULT '', name TEXT DEFAULT '', mime TEXT DEFAULT '', size INTEGER DEFAULT 0,
        got INTEGER DEFAULT 0, sha TEXT DEFAULT '', done INTEGER DEFAULT 0, order_id INTEGER DEFAULT 0, path TEXT DEFAULT '')");
    $pdo->exec("CREATE TABLE IF NOT EXISTS shop_mail (id INTEGER PRIMARY KEY, uid INTEGER, at INTEGER, from_addr TEXT DEFAULT '', supplier TEXT DEFAULT '', subject TEXT DEFAULT '',
        snippet TEXT DEFAULT '', kind TEXT DEFAULT 'other', order_id INTEGER DEFAULT 0, line_id INTEGER DEFAULT 0, tracking TEXT DEFAULT '', customer_msg TEXT DEFAULT '', handled INTEGER DEFAULT 0)");
    $pdo->exec("CREATE UNIQUE INDEX IF NOT EXISTS shop_mail_u ON shop_mail(uid)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS shop_kv (k TEXT PRIMARY KEY, v TEXT)");
    return $pdo;
}
function shop_kv(string $k, string $def = ''): string { $st = shop_db()->prepare('SELECT v FROM shop_kv WHERE k = ?'); $st->execute([$k]); $v = $st->fetchColumn(); return $v === false ? $def : (string) $v; }
function shop_kv_set(string $k, string $v): void { shop_db()->prepare('INSERT OR REPLACE INTO shop_kv (k, v) VALUES (?, ?)')->execute([$k, $v]); }

/* ---------------- settings ---------------- */
const SHOP_BUFFER_H = 2.0;   // default hours between our deadline and the supplier's cut-off (SMR Admin → Print shop → Settings)
/* Hours we bring a supplier's cut-off forward: its own setting if the owner set one, else the shop-wide one. */
function shop_buffer(string $s, ?array $c = null): float {
    $c = $c ?? shop_cfg(); $o = $c['buffer_sup'][$s] ?? null;
    return max(0.0, min(12.0, (float) ($o !== null && $o !== '' ? $o : $c['buffer'])));
}
/* Days after payment to remind a customer who still hasn't sent/approved artwork, and when to hold the order and tell the owner. */
function shop_remind_days(?array $c = null): array { $c = $c ?? shop_cfg(); $d = array_values(array_unique(array_filter(array_map('intval', (array) $c['remind_days']), function ($x) { return $x >= 1 && $x <= 60; }))); sort($d); return $d; }
function shop_hold_days(?array $c = null): int { $c = $c ?? shop_cfg(); return max(1, min(90, (int) $c['hold_days'])); }
function shop_cfg(): array {
    $c = json_decode(shop_kv('cfg'), true) ?: [];
    // supplier rules: saved fees laid over the built-in rules (so new flags like bundle/together always come through)
    $dl = SHOP_DELIVERY; foreach ((array) ($c['delivery'] ?? []) as $k => $v) if (isset($dl[$k]) && is_array($v) && isset($v['fee'])) { $base = $dl[$k]; unset($base['freeOverExVat'], $base['freeOverIncVat']); $dl[$k] = array_intersect_key($v, ['fee' => 1, 'freeOverExVat' => 1, 'freeOverIncVat' => 1]) + $base; }
    $c['delivery'] = $dl;
    $c['delivery_mode'] = 'free';
    if (!array_key_exists('markup', $c) || $c['markup'] === null) $c['markup'] = SHOP_PRICING;   // pricing is always on; checkout has its own switch   // the shop always shows free delivery: each price carries its supplier's charge
    // cut-off buffer (owner 30 Nov): our order/approval deadline is 2 hours before the supplier's advertised cut-off.
    // The price data carries the suppliers' own cut-offs (no buffer in it); the buffer is only applied here and in when() in shop/app.js.
    // Settings saved before then held the old default of 0, which is moved to 2 once (buffer_v marks a buffer set since).
    if (!isset($c['buffer_v'])) { if ((float) ($c['buffer'] ?? 0) == 0.0) $c['buffer'] = SHOP_BUFFER_H; $c['buffer_v'] = 1; }
    return $c + ['markup' => SHOP_PRICING, 'issue_days' => 7, 'checkout' => 0, 'buffer' => SHOP_BUFFER_H, 'buffer_sup' => [], 'remind_days' => [1, 3], 'hold_days' => 7, 'extra_day' => 0, 'discounts' => [], 'stripe' => '', 'use_jobs_stripe' => 1,
        'delivery' => SHOP_DELIVERY, 'delivery_mode' => 'separate', 'proof_cap' => 10.0, 'box' => ['host' => '', 'email' => '', 'pass' => ''], 'push' => 1, 'email_customers' => 1, 'contact' => ['whatsapp' => '', 'phone' => '', 'email' => 'summar@smrgraphics.co.uk']];
}
/* Contact shown to customers (owner 1 Dec: no WhatsApp number for now). Blank WhatsApp/phone = never shown in the shop, its emails
   or its messages; everything falls back to email. Set in SMR Admin → Print shop → Settings → Contact. */
function shop_contact(?array $c = null): array {
    $c = $c ?? shop_cfg(); $k = (array) ($c['contact'] ?? []); $d = function ($v) { return preg_replace('/\D/', '', (string) $v); };
    $e = strtolower(trim((string) ($k['email'] ?? ''))); if (!filter_var($e, FILTER_VALIDATE_EMAIL)) $e = 'summar@smrgraphics.co.uk';
    return ['whatsapp' => $d($k['whatsapp'] ?? ''), 'phone' => $d($k['phone'] ?? ''), 'email' => $e];
}
function shop_num_show(string $n): string { return preg_replace('/^(\d{5})(\d+)$/', '$1 $2', $n); }
/* "summar@… · WhatsApp 07… · Call 07…" with only the parts that are set */
function shop_contact_line(?array $c = null): string {
    $k = shop_contact($c); $p = [$k['email']];
    if ($k['whatsapp'] !== '') $p[] = 'WhatsApp ' . shop_num_show($k['whatsapp']);
    if ($k['phone'] !== '' && $k['phone'] !== $k['whatsapp']) $p[] = shop_num_show($k['phone']);
    return implode(' · ', $p);
}
/* " or message us on WhatsApp" when a number is set, else " or email us at …" (for customer-facing errors) */
function shop_or_wa(string $who = 'us'): string { $k = shop_contact(); return $k['whatsapp'] !== '' ? ' or message ' . $who . ' on WhatsApp' : ' or email ' . $who . ' at ' . $k['email']; }
function shop_cfg_save(array $c): void { shop_kv_set('cfg', json_encode($c)); }
function shop_stripe_key(): string {
    $c = shop_cfg();
    if ($c['stripe'] !== '') return mail_decrypt($c['stripe']);
    if ((int) $c['use_jobs_stripe'] && is_file(__DIR__ . '/jobs.php')) { require_once __DIR__ . '/jobs.php'; return jobs_stripe_key(); }
    return '';
}
/* A markup must be set before anything can be sold (owner rule: never go live at cost price). */
function shop_markup_ok(?array $m): bool { if (is_array($m) && ($m['type'] ?? '') === 'model') return shop_model_ok($m); return is_array($m) && in_array($m['type'] ?? '', ['percent', 'times'], true) && (float) ($m['value'] ?? 0) > 0 && ($m['type'] !== 'times' || (float) $m['value'] >= 1); }
function shop_payable(): array {
    $c = shop_cfg(); $why = [];
    if (!shop_markup_ok($c['markup'])) $why[] = 'markup';
    if (!(int) $c['checkout']) $why[] = 'off';
    if (shop_stripe_key() === '' && empty($GLOBALS['SHOP_STRIPE_FAKE'])) $why[] = 'stripe';
    return $why;
}
function shop_cfg_public(): array {   // what the shop page is told (no secrets, no discount codes)
    $c = shop_cfg();
    // prices arrive already worked out (served mode): the page never sees costs, suppliers or the profit rules
    return ['markup' => null, 'served' => true, 'dataUrl' => '/shop/api.php?a=pdata&f=', 'checkoutEnabled' => !shop_payable(), 'cutoffBufferHours' => (float) $c['buffer'],
        'cutoffBuffers' => (object) array_combine(array_map('shop_pub_tag', array_keys(SHOP_SUPPLIERS)), array_map(function ($s) use ($c) { return shop_buffer($s, $c); }, array_keys(SHOP_SUPPLIERS))),
        'extraDays' => (int) $c['extra_day'], 'delivery' => shop_pub_rules($c['delivery']), 'issueDays' => shop_issue_days(), 'deliveryMode' => $c['delivery_mode'], 'spellCheckLive' => true, 'server' => true, 'discounts' => new stdClass(), 'contact' => shop_contact($c)];
}
function shop_cfg_admin(): array {
    $c = shop_cfg(); $k = shop_stripe_key();
    $box = $c['box'];
    return ['markup' => $c['markup'], 'pricing_default' => SHOP_PRICING, 'examples' => shop_markup_ok($c['markup']) && ($c['markup']['type'] ?? '') === 'model' ? shop_price_examples($c['markup']) : [], 'issue_days' => shop_issue_days(), 'checkout' => (int) $c['checkout'], 'buffer' => (float) $c['buffer'], 'buffer_sup' => (object) array_filter((array) $c['buffer_sup'], function ($v) { return $v !== null && $v !== ''; }),
        'remind_days' => shop_remind_days($c), 'hold_days' => shop_hold_days($c), 'extra_day' => (int) $c['extra_day'], 'discounts' => $c['discounts'],
        'stripe' => $k !== '', 'stripe_own' => $c['stripe'] !== '', 'stripe_hint' => $k !== '' ? substr($k, 0, 8) . '…' . substr($k, -4) : '', 'stripe_test' => strpos($k, 'sk_test_') === 0,
        'use_jobs_stripe' => (int) $c['use_jobs_stripe'], 'delivery' => $c['delivery'], 'delivery_mode' => $c['delivery_mode'], 'proof_cap' => (float) $c['proof_cap'],
        'proof_spent' => round((float) shop_kv('pr-spent-' . date('Y-m'), '0'), 3), 'proof_checks' => (int) shop_kv('pr-n-' . date('Y-m'), '0'),
        'box' => ['host' => $box['host'], 'email' => $box['email'], 'set' => $box['pass'] !== ''], 'push' => (int) $c['push'], 'email_customers' => (int) $c['email_customers'],
        'mail' => (bool) mail_cfg(), 'payable' => shop_payable(), 'suppliers' => SHOP_SUPPLIERS, 'contact' => shop_contact($c),
        'owner_prices' => array_map(function ($e) { return $e + ['check' => shop_owner_check((string) $e['pid'], (array) ($e['sel'] ?? []), (int) $e['qty'], (int) $e['price'])]; }, shop_owner_prices()),
        // for the discount form: what a code can be limited to (products on sale and their categories)
        'disc_products' => array_values(array_map(function ($e) { return [$e['id'], $e['name'], $e['cat']]; }, array_filter((shop_read_json('index.json')['products'] ?? []), function ($e) { return empty($e['hold']) && empty($e['soon']); }))),
        'disc_cats' => array_values(array_unique(array_map(function ($e) { return $e['cat']; }, array_filter((shop_read_json('index.json')['products'] ?? []), function ($e) { return empty($e['hold']) && empty($e['soon']); }))))];
}

/* ---------------- money ---------------- */
function shop_p(float $pounds): int { return (int) round($pounds * 100); }
/* Selling price in pence for a supplier cost in pounds: markup, then UP to whole pounds (never .99 / .90). No markup = cost (preview only). */
function shop_sell(float $cost, ?array $m = null): int {
    $m = $m ?? shop_cfg()['markup'];
    if (!shop_markup_ok($m)) return shop_p($cost);
    if ($m['type'] === 'model') return shop_price_for($cost, $m) * 100;
    $v = $m['type'] === 'percent' ? $cost * (1 + (float) $m['value'] / 100) : $cost * (float) $m['value'];
    return (int) ceil(round($v, 6)) * 100;
}
function shop_money(int $p): string { return '£' . number_format($p / 100, $p % 100 ? 2 : 0); }

/* ---------------- dates (same rules as the shop page) ---------------- */
function shop_wd(int $t): bool { $w = (int) date('N', $t); return $w < 6 && !in_array(date('Y-m-d', $t), SHOP_HOL, true); }
function shop_next_wd(int $t): int { do { $t = strtotime('+1 day', $t); } while (!shop_wd($t)); return $t; }
function shop_add_wd(int $n, int $from): int { for ($k = 0; $k < $n; $k++) $from = shop_next_wd($from); return $from; }
/* When an option arrives if ordered (and artwork approved) at $now, and the deadline to get that date. $e = [days, cost, supplier, priceId, cutoffHour].
   'deadline' = our order/approval deadline (supplier cut-off minus the buffer), 'sup_cut' = the supplier's own cut-off that day (Europe/London). */
function shop_when(array $e, int $now = 0): array {
    $now = $now ?: now(); $c = shop_cfg();
    $buf = shop_buffer((string) $e[2], $c);
    $cut = max(0.0, (float) $e[4] - $buf);
    $start = strtotime(date('Y-m-d 00:00:00', $now));
    $h = (int) date('G', $now) + (int) date('i', $now) / 60 + (int) date('s', $now) / 3600;
    if (!shop_wd($start) || $h >= $cut) $start = shop_next_wd($start);
    $deadline = shop_at($start, $cut);
    $arrive = shop_add_wd((int) $e[0] + (int) $c['extra_day'], $start);
    return ['arrive' => $arrive, 'key' => date('Y-m-d', $arrive), 'deadline' => $deadline, 'sup_cut' => shop_at($start, (float) $e[4]), 'buffer' => $buf];
}
/* A clock time on a day: $hours after midnight, London time (right on the days the clocks change too). */
function shop_at(int $day, float $hours): int { return mktime(0, (int) round($hours * 60), 0, (int) date('n', $day), (int) date('j', $day), (int) date('Y', $day)); }
/* The same for a saved order line (its supplier, speed and cut-off), e.g. when the customer approves a proof after ordering. */
function shop_line_when(array $l, int $now = 0): array { return shop_when([(int) $l['days'], 0, (string) $l['supplier'], (string) $l['price_id'], (float) $l['cutoff']], $now); }
/* The supplier's cut-off for a saved line's deadline day. */
function shop_line_sup_cut(array $l): int { $d = (int) $l['deadline']; return $d ? shop_at(strtotime(date('Y-m-d 00:00:00', $d - 1)), (float) $l['cutoff']) : 0; }

/* ---------------- products & prices ---------------- */
function shop_product(string $pid): ?array {
    static $cache = [];
    if (!preg_match('/^[a-z0-9-]{2,40}$/', $pid)) return null;
    if (isset($cache[$pid])) return $cache[$pid];
    static $ix = null, $soon = [], $bund = [], $lst = [];
    if ($ix === null) { $ix = []; $j = shop_read_json('index.json'); foreach (($j['products'] ?? []) as $e) { if (!empty($e['soon']) || !empty($e['hold'])) $soon[$e['id']] = 1; if (!empty($e['f'])) $ix[$e['id']] = $e['f']; if (!empty($e['base']) && is_array($e['fix'] ?? null)) $lst[$e['id']] = $e; } }
    if (isset($soon[$pid])) return null; // "coming soon" or on hold for the owner to review: can't be priced or ordered
    if (isset($lst[$pid])) { // a listing (A5 Flyers, A4 Tri-Fold Leaflets…) = its base product with some options fixed
        $e = $lst[$pid]; $p = $e['base'] !== $pid ? shop_product((string) $e['base']) : null; if (!$p) return null;
        foreach ($e['fix'] as $o => $a) { $i = array_search($o, $p['opts'], true); if ($i === false || !is_array($a)) return null; $p['values'][$i] = array_values(array_intersect($p['values'][$i], $a)); }
        $p['id'] = $pid; $p['name'] = (string) $e['name']; $p['fix'] = $e['fix']; $p['base'] = $e['base'];
        return $cache[$pid] = $p;
    }
    if (shop_data_file($pid . '.json') !== '') $p = shop_read_json($pid . '.json');
    else { // small products share one file per category (index.json says which)
        $bf = $ix[$pid] ?? '';
        if ($bf === '' || !preg_match('/^c-[a-z0-9-]+\.json$/', $bf) || shop_data_file($bf) === '') return null;
        if (!isset($bund[$bf])) $bund[$bf] = shop_read_json($bf) ?: [];
        $p = $bund[$bf][$pid] ?? null;
    }
    // Products with one fixed spec (opts: []) are sold by quantity only; their prices sit under the key ''.
    if (!is_array($p) || !isset($p['opts']) || !is_array($p['opts'])) return null;
    if (!$p['opts'] && !isset(($p['prices'] ?? [])[''])) return null;
    $p['prices'] = $p['prices'] ?? [];
    return $cache[$pid] = $p;
}
/* The supplier options for one spec + quantity, straight from the data files (chunked products load their part). */
// Options the owner has put on hold (30 Nov 2026): kept in the data for bespoke quotes, never sold online.
// index.json "optHold": {product id: [{"o": option, "v": [values], "unless": {option: [values]}}]}
// Supplier price lines that failed the 30 Nov price check (scraped before the supplier's calculator updated etc.):
// never sold until re-checked. index.json "hidePid": [price_id, ...]
/* Supplier delivery that is already inside a line's cost (pence), shown in SMR Admin as "incl. £5.48 delivery".
   We Print Lanyards' checkout charge by quantity, inc VAT (weprintlanyards/NOTES.md, 1 Dec; same as wpl_lanyards.py). */
function shop_sup_delivery(string $sup, int $qty): int {
    if ($sup !== 'WPL') return 0;
    return $qty <= 10 ? 367 : ($qty <= 1000 ? 548 : ($qty <= 2500 ? 1037 : 1525));
}
/* Ready-made items (owner 1 Dec: ready-made lanyards, NHS lanyards, card holders, badge reels): index.json "noart": 1.
   Nothing is printed, so the line needs no artwork or proof and goes straight to "to place". */
function shop_noart(string $pid): bool {
    static $N = null;
    if ($N === null) { $N = []; $j = shop_read_json('index.json'); foreach (($j['products'] ?? []) as $e) if (!empty($e['noart'])) $N[$e['id']] = 1; }
    return isset($N[$pid]);
}
function shop_hidden_pids(): array {
    static $H = null;
    if ($H === null) { $j = shop_read_json('index.json'); $H = array_fill_keys(array_map('strval', (array) ($j['hidePid'] ?? [])), 1); }
    return $H;
}
function shop_strip_hidden(array $byQ): array {
    $H = shop_hidden_pids(); if (!$H) return $byQ;
    $o = [];
    foreach ($byQ as $q => $es) { if (!is_array($es)) continue; $k = array_values(array_filter($es, function ($e) use ($H) { return !isset($H[(string) ($e[3] ?? '')]); })); if ($k) $o[$q] = $k; }
    return $o;
}
function shop_opt_held(array $ids, array $sel): bool {
    static $H = null;
    if ($H === null) { $j = shop_read_json('index.json'); $H = is_array($j['optHold'] ?? null) ? $j['optHold'] : []; }
    foreach (array_unique(array_filter($ids)) as $id) foreach (($H[$id] ?? []) as $h) {
        if (!in_array($sel[$h['o']] ?? null, $h['v'] ?? [], true)) continue;
        $skip = false; foreach (($h['unless'] ?? []) as $o => $vs) if (in_array($sel[$o] ?? null, $vs, true)) $skip = true;
        if (!$skip) return true;
    }
    return false;
}
function shop_entries(string $pid, array $sel, int $qty): ?array {
    $p = shop_product($pid); if (!$p) return null;
    $vals = [];
    foreach ($p['opts'] as $o) { if (!isset($sel[$o]) || !is_string($sel[$o])) return null; $vals[] = $sel[$o]; }
    foreach (($p['fix'] ?? []) as $o => $a) if (!in_array($sel[$o], $a, true)) return null;   // a listing only sells its own sizes / folds
    if (shop_opt_held([$pid, (string) ($p['id'] ?? ''), (string) ($p['base'] ?? '')], $sel)) return null;   // owner put this option on hold (bespoke quotes only)
    $key = implode('|', $vals);
    $prices = $p['prices'];
    if (!isset($prices[$key]) && !empty($p['chunks']['files'])) {
        $ck = implode('|', array_slice($vals, 0, (int) $p['chunks']['n']));
        $file = $p['chunks']['files'][$ck] ?? '';
        if ($file !== '' && shop_data_file($file) !== '') {
            $part = shop_read_json($file) ?: [];
            if (isset($part['prices']) && is_array($part['prices'])) $part = $part['prices'];
            $prices = $part + $prices;
        }
    }
    $row = shop_strip_hidden((array) ($prices[$key] ?? []));
    $t = $row[(string) $qty] ?? null;
    if (!is_array($t) || !$t) return null;
    // quantity ladder (shop_ladder): each entry carries [6] = ladder price, [7] = normal price, in whole pounds
    $lad = shop_ladder($row, shop_cfg(), shop_owner_for([$pid, (string) ($p['id'] ?? ''), (string) ($p['base'] ?? '')], $sel));   // owner-set prices too
    foreach ($t as $i => $e) { $x = $lad[$qty][$i] ?? $lad[(string) $qty][$i] ?? null; if ($x) { $t[$i][6] = $x[0]; $t[$i][7] = $x[1]; if (!empty($x[2])) $t[$i][8] = 1; } }
    return $t;
}
/* Promo colours (owner 1 Dec 2026): umbrellas, power banks and pens come in the supplier's own colours, which don't change the
   price, so colour is a choice outside the price key: index.json "colours" {product: {o: model option, sup: the supplier option
   it replaces, label, m: {model: [[supplier name, hex, shown name?], ...]}}}; the line's sel carries it under SHOP_COL_K. */
const SHOP_COL_K = 'Chosen colour';
function shop_colour_def(array $p, array $sel): ?array {
    static $C = null;
    if ($C === null) { $j = shop_read_json('index.json'); $C = is_array($j['colours'] ?? null) ? $j['colours'] : []; }
    foreach ([(string) ($p['id'] ?? ''), (string) ($p['base'] ?? '')] as $id) {
        $c = $C[$id] ?? null; if (!is_array($c)) continue;
        $L = $c['m'][implode('|', array_map(function ($o) use ($sel) { return (string) ($sel[$o] ?? ''); }, (array) $c['o']))] ?? null;   // model = one option, or several joined with | (water bottles: Type + Capacity)
        return is_array($L) && $L ? $c + ['list' => $L] : null;
    }
    return null;
}
/* the chosen colour [supplier name, hex, shown name?] (null = not chosen or not one of that model's colours) */
function shop_colour_pick(array $p, array $sel): ?array {
    $d = shop_colour_def($p, $sel); $v = $sel[SHOP_COL_K] ?? null; if (!$d || !is_string($v)) return null;
    foreach ($d['list'] as $c) if ($c[0] === $v) return $c;
    return null;
}
/* "Canopy colour: Royal Blue" for emails and lists ('' when the line has no colour choice) */
function shop_colour_txt(array $p, array $sel): string { $c = shop_colour_pick($p, $sel); $d = $c ? shop_colour_def($p, $sel) : null; return $c ? $d['label'] . ': ' . ($c[2] ?? $c[0]) : ''; }
/* the supplier's own spec with the chosen colour in the supplier's words and spelling ("Colour: Royal Blue (#0033A0)") */
function shop_colour_sup_spec(string $spec, array $p, array $sel): string {
    $c = shop_colour_pick($p, $sel); if (!$c) return $spec; $d = shop_colour_def($p, $sel);
    $seg = $d['sup'] . ': ' . $c[0] . (!empty($c[1]) ? ' (' . $c[1] . ')' : ''); $parts = $spec === '' ? [] : explode('; ', $spec); $done = false;
    foreach ($parts as &$x) if (preg_match('/^(' . preg_quote($d['sup'], '/') . '|' . preg_quote($d['label'], '/') . '): /', $x)) { $x = $seg; $done = true; } unset($x);
    if (!$done) $parts[] = $seg;
    return implode('; ', $parts);
}
/* "Size: A5 · Paper: 150gsm Silk · Printed sides: Double sided" for Stripe and invoices: each option with its label, blanks (—) left out */
function shop_spec_readable(string $spec, string $sep = ' · '): string {
    $o = [];
    foreach (explode('; ', $spec) as $part) { $kv = explode(': ', $part, 2); if (count($kv) < 2) { if (trim($part) !== '') $o[] = trim($part); continue; }
        $v = trim($kv[1]); if ($v === '' || $v === '—') continue; $o[] = trim($kv[0]) . ': ' . $v; }
    return implode($sep, $o);
}
function shop_spec_text(array $p, array $sel): string {
    $d = shop_colour_def($p, $sel); $c = $d ? shop_colour_pick($p, $sel) : null; $o = [];
    foreach ($p['opts'] as $k) if (($sel[$k] ?? '') !== '—' || ($d && $k === $d['sup'])) $o[] = $d && $k === $d['sup'] ? $d['label'] . ': ' . ($c ? ($c[2] ?? $c[0]) : 'not chosen') : $k . ': ' . ($sel[$k] ?? '');   // the colour the price was read in never reaches the spec
    return implode('; ', $o);
}
/* Which of two options for one line is better: item + the delivery it carries on its own (a dearer, faster option can be
   cheaper overall once it passes a supplier's free-delivery threshold), then the lower customer price (quantity ladder),
   then the later order deadline. Same order as candBetter() / cell() in shop/app.js, so the page and the server pick the same option. */
function shop_cand_better(array $a, array $b, array $rules, int $now): bool {
    $x = (float) $a[1] + shop_line_fee((string) $a[2], (float) $a[1], $rules); $y = (float) $b[1] + shop_line_fee((string) $b[2], (float) $b[1], $rules);
    if (abs($x - $y) > 1e-9) return $x < $y;
    $pa = (int) ($a[6] ?? 0); $pb = (int) ($b[6] ?? 0); if ($pa !== $pb) return $pa < $pb;
    return shop_when($a, $now)['deadline'] > shop_when($b, $now)['deadline'];
}
/* best entry per supplier that arrives by the chosen date (else the earliest arrival), best first */
function shop_candidates(array $entries, string $byKey, int $now, bool &$late = false, ?array $rules = null): array {
    $rules = $rules ?? shop_cfg()['delivery'];
    $by = [];
    foreach ($entries as $e) { $w = shop_when($e, $now); if ($w['key'] <= $byKey && (!isset($by[$e[2]]) || shop_cand_better($e, $by[$e[2]], $rules, $now))) $by[$e[2]] = $e; }
    if (!$by) {
        $late = true; $soon = null;
        foreach ($entries as $e) { $k = shop_when($e, $now)['key']; if ($soon === null || $k < $soon) $soon = $k; }
        foreach ($entries as $e) if (shop_when($e, $now)['key'] === $soon && (!isset($by[$e[2]]) || shop_cand_better($e, $by[$e[2]], $rules, $now))) $by[$e[2]] = $e;
    }
    $c = array_values($by); usort($c, function ($a, $b) use ($rules, $now) { return shop_cand_better($a, $b, $rules, $now) ? -1 : (shop_cand_better($b, $a, $rules, $now) ? 1 : 0); });
    return $c;
}
/* Supplier delivery charge for one amount (pounds inc VAT) */
function shop_line_fee(string $s, float $cost, array $rules): float {
    $r = $rules[$s] ?? ['fee' => 0]; $f = (float) ($r['fee'] ?? 0);
    if (!empty($r['freeOverExVat']) && $cost / 1.2 >= (float) $r['freeOverExVat']) $f = 0;
    if (!empty($r['freeOverIncVat']) && $cost >= (float) $r['freeOverIncVat']) $f = 0;
    return $f;
}
/* Delivery charge carried by each line: bundle suppliers charge once per order (on their first line), others per item. Same as perFees() in shop/app.js. */
function shop_per_fees(array $pick, array $rules): array {
    $per = array_fill(0, count($pick), 0.0); $subs = []; $first = [];
    foreach ($pick as $i => $e) {
        $s = $e[2];
        if (!empty($rules[$s]['bundle'])) { $subs[$s] = ($subs[$s] ?? 0) + $e[1]; if (!isset($first[$s])) $first[$s] = $i; }
        else $per[$i] = shop_line_fee($s, (float) $e[1], $rules);
    }
    foreach ($subs as $s => $v) $per[$first[$s]] = $v > 0 ? shop_line_fee($s, (float) $v, $rules) : 0;
    return $per;
}
/* Supplier delivery charges per supplier for a set of picks (pounds) */
function shop_fees(array $pick, array $rules): array {
    $per = shop_per_fees($pick, $rules); $fees = [];
    foreach ($pick as $i => $e) $fees[$e[2]] = ($fees[$e[2]] ?? 0) + $per[$i];
    return $fees;
}
/* Cheapest Print Online makes every item in one order at one turnaround: use the fastest any line needs. Same as harmonise() in shop/app.js. */
function shop_harmonise(array $pick, array $entries): ?array {
    return $pick;   // owner 1 Dec: a price never goes up without the customer choosing it, so lines keep their own speed (kept for reference below)
    $idx = []; foreach ($pick as $i => $e) if ($e[2] === 'CPO') $idx[] = $i;
    if (count($idx) < 2) return $pick;
    $T = min(array_map(function ($i) use ($pick) { return (int) $pick[$i][0]; }, $idx));
    foreach ($idx as $i) if ((int) $pick[$i][0] !== $T) {
        $b = null; foreach ($entries[$i] as $e) if ($e[2] === 'CPO' && (int) $e[0] === $T && (!$b || $e[1] < $b[1])) $b = $e;
        if (!$b) return null; $pick[$i] = $b;
    }
    return $pick;
}
/* Picks a supplier per line so items + supplier delivery cost the least (max 4 options per line, 20,000 combinations). */
function shop_route(array $cands, array $rules, array $entries = []): ?array {
    $best = null; $pick = []; $n = 0;
    $rec = function (int $i) use (&$rec, &$best, &$pick, &$n, $cands, $rules, $entries) {
        if ($n > 20000) return;
        if ($i === count($cands)) {
            $n++; ksort($pick); $ps = $entries ? shop_harmonise($pick, $entries) : $pick; if (!$ps) return;
            $per = shop_per_fees($ps, $rules); $items = 0; foreach ($ps as $e) $items += $e[1];
            $t = $items + array_sum($per);
            if (!$best || $t < $best['t'] - 1e-9) $best = ['t' => $t, 'items' => $items, 'per' => $per, 'fees' => shop_fees($ps, $rules), 'pick' => $ps];
            return;
        }
        foreach (array_slice($cands[$i], 0, 4) as $c) { $pick[$i] = $c; $rec($i + 1); }
    };
    $rec(0);
    return $best;
}
/* Parcels: suppliers marked together send an order as one parcel, on its slowest item's date. Returns the arrival key per line. */
// $promise: the date each line was chosen for; a line is never promised an earlier one (same as promised() in shop/app.js)
function shop_arrivals(array $pick, array $rules, int $now, array $promise = []): array {
    $arr = []; $grp = [];
    foreach ($pick as $i => $e) { $arr[$i] = shop_when($e, $now)['key']; $p = (string) ($promise[$i] ?? ''); if (preg_match('/^\d{4}-\d\d-\d\d$/', $p) && $p < '2999' && $p > $arr[$i]) $arr[$i] = $p; if (!empty($rules[$e[2]]['together'])) $grp[$e[2]][] = $i; }
    foreach ($grp as $ids) { $m = max(array_map(function ($i) use ($arr) { return $arr[$i]; }, $ids)); foreach ($ids as $i) $arr[$i] = $m; }
    return $arr;
}
/* Discount code (server side only; codes are never sent to the page). */
/* Discount codes (owner, 1 Dec). A code can be limited to chosen products and/or categories, can need a minimum spend (on the
   items it applies to), and runs between optional start and end dates for a number of uses. It can never take a line or the
   order below the profit floor (shop_floor_profit after the card fee): the discount is cut to what the floor allows and the
   customer is told what it gives ("This code gives £X off this order"). $lines = shop_quote()'s lines (sell + cost in pence). */
function shop_disc_applies(array $d, string $pid): bool {
    $P = array_values(array_filter((array) ($d['products'] ?? []))); $K = array_values(array_filter((array) ($d['cats'] ?? [])));
    if (!$P && !$K) return true;
    static $ix = null; if ($ix === null) { $ix = []; foreach ((shop_read_json('index.json')['products'] ?? []) as $e) $ix[$e['id']] = $e; }
    $e = $ix[$pid] ?? []; $base = (string) ($e['base'] ?? '');
    if ($P && (in_array($pid, $P, true) || ($base !== '' && in_array($base, $P, true)))) return true;
    $cats = array_merge([(string) ($e['cat'] ?? '')], (array) ($e['xcat'] ?? []));
    if ($base !== '' && isset($ix[$base])) $cats[] = (string) $ix[$base]['cat'];
    return $K && (bool) array_intersect($K, $cats);
}
function shop_disc_min_price(float $cost, array $M): int {   // the lowest price (pence) a line of this cost may be sold at after a discount
    $fee = (float) ($M['cardPct'] ?? 0) / 100;
    return (int) ceil(round(($cost + (float) ($M['cardFixed'] ?? 0) + shop_floor_profit($cost, $M)) / (1 - $fee) * 100, 4));
}
function shop_discount(string $code, int $items, int $now = 0, array $lines = []): ?array {
    $code = strtoupper(trim($code)); if ($code === '') return null;
    $d = shop_cfg()['discounts'][$code] ?? null;
    $now = $now ?: now();
    if (!$d || empty($d['on'])) return null;
    if (!empty($d['from']) && $now < (int) $d['from']) return null;
    if (!empty($d['until']) && $now > (int) $d['until']) return null;
    if (!empty($d['max']) && (int) ($d['uses'] ?? 0) >= (int) $d['max']) return null;
    $M = shop_cfg()['markup']; $model = shop_markup_ok($M) && ($M['type'] ?? '') === 'model';
    $elig = $lines ? array_values(array_filter($lines, function ($l) use ($d) { return shop_disc_applies($d, (string) $l['pid']); })) : [];
    $base = $lines ? array_sum(array_column($elig, 'sell')) : $items;
    if ($lines && !$elig) return ['code' => $code, 'off' => 0, 'why' => 'items', 'note' => 'This code doesn’t apply to anything in your basket.'];
    if (!empty($d['min']) && $base < (int) round((float) $d['min'] * 100)) return ['code' => $code, 'off' => 0, 'why' => 'min', 'min' => (float) $d['min']];
    $want = ($d['type'] ?? 'percent') === 'percent' ? (int) floor($base * (float) $d['value'] / 100) : (int) round((float) $d['value'] * 100);
    $want = min($base, max(0, $want)); $off = $want;
    if ($model && $lines) {   // the profit floor: on each line the code applies to, and on the whole order
        $room = 0; foreach ($elig as $l) $room += max(0, (int) $l['sell'] - shop_disc_min_price(((int) $l['cost'] + (int) $l['delivery_cost']) / 100, $M));
        $tc = array_sum(array_map(function ($l) { return (int) $l['cost'] + (int) $l['delivery_cost']; }, $lines)) / 100;
        $off = min($off, $room, max(0, $items - shop_disc_min_price($tc, $M)));
    }
    if (shop_markup_ok($M)) $off = (int) floor($off / 100) * 100;   // whole pounds
    $r = ['code' => $code, 'off' => $off, 'type' => $d['type'] ?? 'percent', 'value' => (float) $d['value'], 'want' => $want];
    if ($off < $want) $r += ['why' => 'floor', 'note' => $off > 0 ? 'This code gives ' . shop_money($off) . ' off this order.' : 'This code can’t take anything more off this order.'];
    elseif ($lines && count($elig) < count($lines)) $r['note'] = 'This code gives ' . shop_money($off) . ' off the items it covers.';
    return $r;
}
/* Prices a basket from the data files. $lines = [{pid, sel, qty, days (Y-m-d target), ...}]. Throws on anything that can't be priced. */
function shop_quote(array $lines, string $code = '', int $now = 0, string $qtok = ''): array {
    $now = $now ?: now(); $c = shop_cfg(); $rules = $c['delivery'];
    if (!$lines) throw new RuntimeException('Your basket is empty.');
    if (count($lines) > 30) throw new RuntimeException('Too many items in one order. Please split it into two orders.');
    $cands = []; $meta = []; $ents = [];
    foreach ($lines as $i => $l) {
        $pid = (string) ($l['pid'] ?? ''); $sel = is_array($l['sel'] ?? null) ? $l['sel'] : []; $qty = (int) ($l['qty'] ?? 0);
        $p = shop_product($pid);
        $ent = $p ? shop_entries($pid, $sel, $qty) : null;
        if (!$ent) throw new RuntimeException('One item in your basket can no longer be priced (' . ($p['name'] ?? $pid) . '). Please remove it and add it again.');
        if ($p && shop_colour_def($p, $sel)) { if (!shop_colour_pick($p, $sel)) throw new RuntimeException('Please choose a colour for the ' . $p['name'] . ' in your basket (tap Change).'); }
        else unset($sel[SHOP_COL_K]);   // only products with supplier colours carry one
        $days = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($l['days'] ?? '')) ? (string) $l['days'] : '2999-12-31';
        $late = false;
        $cands[$i] = shop_candidates($ent, $days, $now, $late, $rules); $ents[$i] = $ent;
        $meta[$i] = ['p' => $p, 'sel' => $sel, 'qty' => $qty, 'days' => $days, 'late' => $late];
    }
    $R = shop_route($cands, $rules, $ents);
    if (!$R) throw new RuntimeException('Your basket could not be priced. Please try again.');
    // what the customer pays: each line's markup price with the supplier delivery it carries (delivery is shown as free)
    $out = []; $items = 0; $cost = 0; $arr = shop_arrivals($R['pick'], $rules, $now, array_map(function ($m) { return $m['late'] ? '' : $m['days']; }, $meta));
    foreach ($R['pick'] as $i => $e) {
        $lineCost = (float) $e[1] + (float) $R['per'][$i];
        $sell = shop_sell($lineCost, $c['markup']);
        if (isset($e[6], $e[7])) $sell = max(100, $sell + ((int) $e[6] - (int) $e[7]) * 100);   // quantity ladder
        // a ladder cut never takes a line under the ladder floor on what that line really costs (a bundled line has no delivery of its own,
        // so the cut worked out on the price with delivery could leave it at £1-2 profit). Same in shop_pub_entry() and capSell() in shop/app.js.
        if (isset($e[6], $e[7]) && (int) $e[6] < (int) $e[7] && empty($e[8])) $sell = max($sell, shop_floor_price($lineCost, $c['markup']) * 100);   // [8] = owner price: as he set it
        $m = $meta[$i];
        $w = shop_when($e, $now); $w['key'] = $arr[$i];
        $out[] = ['i' => $i, 'pid' => $m['p']['id'], 'name' => shop_line_label((string) $m['p']['id'], $m['sel']), 'sel' => $m['sel'], 'spec' => shop_spec_text($m['p'], $m['sel']), 'qty' => $m['qty'],
            'supplier' => $e[2], 'price_id' => (string) $e[3], 'days' => (int) $e[0], 'cutoff' => (float) $e[4], 'cost' => shop_p((float) $e[1]), 'sell' => $sell,
            'arrive' => $w['key'], 'deadline' => $w['deadline'], 'late' => $m['late'], 'delivery_cost' => shop_p((float) $R['per'][$i]),
            'bundled' => !empty($rules[$e[2]]['bundle']) && (float) $R['per'][$i] == 0.0 && shop_line_fee($e[2], (float) $e[1], $rules) > 0];
        $items += $sell; $cost += shop_p((float) $e[1]);
    }
    $supDel = shop_p(array_sum($R['fees']));
    $delivery = 0;
    if ($qtok !== '') { $H = ['lines' => $out, 'items' => $items, 'total' => $items, 'margin' => 0]; shop_quote_hold($H, $qtok); $out = $H['lines']; $items = $H['items']; }
    $d = $code !== '' ? shop_discount($code, $items, $now, $out) : null;
    $off = $d ? (int) $d['off'] : 0;
    return ['lines' => $out, 'items' => $items, 'delivery' => $delivery, 'discount' => $off, 'disc' => $d, 'total' => $items + $delivery - $off,
        'cost' => $cost, 'sup_delivery' => $supDel, 'fees' => $R['fees'], 'margin' => $items + $delivery - $off - $cost - $supDel, 'priced_at' => $now];
}

/* ---------------- postcodes ---------------- */
function shop_pc(string $pc): string { $pc = strtoupper(preg_replace('/\s+/', '', $pc)); return strlen($pc) > 3 ? substr($pc, 0, -3) . ' ' . substr($pc, -3) : $pc; }
function shop_pc_valid(string $pc): bool { return (bool) preg_match('/^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/', shop_pc($pc)); }
function shop_pc_mainland(string $pc): bool { return shop_pc_valid($pc) && !preg_match(SHOP_BLOCK_PC, shop_pc($pc)); }

/* ---------------- orders ---------------- */
function shop_order(int $id): ?array { $st = shop_db()->prepare('SELECT * FROM shop_orders WHERE id = ?'); $st->execute([$id]); return $st->fetch() ?: null; }
function shop_order_by_token(string $t): ?array { if (!preg_match('/^[A-Za-z0-9_-]{16,40}$/', $t)) return null; $st = shop_db()->prepare('SELECT * FROM shop_orders WHERE token = ?'); $st->execute([$t]); return $st->fetch() ?: null; }
function shop_lines(int $oid): array { $st = shop_db()->prepare('SELECT * FROM shop_lines WHERE order_id = ? ORDER BY n'); $st->execute([$oid]); return $st->fetchAll(); }
function shop_line(int $id): ?array { $st = shop_db()->prepare('SELECT * FROM shop_lines WHERE id = ?'); $st->execute([$id]); return $st->fetch() ?: null; }
function shop_ev(int $oid, string $what, int $lid = 0, string $who = 'system'): void { shop_db()->prepare('INSERT INTO shop_events (order_id, line_id, at, what, who) VALUES (?,?,?,?,?)')->execute([$oid, $lid, now(), $what, $who]); }
function shop_host(): string { return site_base(); }   // fixed address, never the request's Host header (bootstrap.php)
function shop_order_url(array $o): string { return shop_host() . '/shop/#/order/' . $o['token']; }
function shop_push(string $title, string $body, string $tag): void { if (!(int) shop_cfg()['push']) return; try { push_all($title, $body, '/demo-admin/#shop', $tag); } catch (Throwable $e) {} }

/* Customer details + basket in, order saved (status pending) out. Everything is checked again here. */
function shop_create(array $in, int $now = 0): array {
    $now = $now ?: now();
    $s = function ($k, $max = 120) use ($in) { return mb_substr(trim((string) ($in['customer'][$k] ?? '')), 0, $max); };
    $cu = ['first' => $s('first', 60), 'last' => $s('last', 60), 'email' => strtolower($s('email', 160)), 'phone' => $s('phone', 30), 'company' => $s('company', 120)];
    $err = [];
    if ($cu['first'] === '' || $cu['last'] === '') $err[] = 'Please give your name.';
    if (!filter_var($cu['email'], FILTER_VALIDATE_EMAIL)) $err[] = 'Please check your email address.';
    if (strlen(preg_replace('/\D/', '', $cu['phone'])) < 10) $err[] = 'Please check your phone number.';
    $addr = function (string $p) use ($s) { return ['name' => $s($p . 'name', 100), 'line1' => $s($p . 'line1'), 'line2' => $s($p . 'line2'), 'town' => $s($p . 'town', 80), 'postcode' => shop_pc($s($p . 'postcode', 12))]; };
    $d = $addr('d');
    if ($d['line1'] === '' || $d['town'] === '') $err[] = 'Please give the full delivery address.';
    if (!shop_pc_valid($d['postcode'])) $err[] = 'Please enter a UK postcode for delivery.';
    elseif (!shop_pc_mainland($d['postcode'])) $err[] = 'Sorry, we can only deliver to mainland UK addresses at the moment, so we can\'t send to ' . $d['postcode'] . '.';
    $same = !empty($in['customer']['sameBilling']);
    $b = $same ? $d : $addr('b');
    if (!$same && ($b['line1'] === '' || !shop_pc_valid($b['postcode']))) $err[] = 'Please check the billing address.';
    if (empty($in['terms'])) $err[] = 'Please agree to the terms.';
    if ($err) throw new RuntimeException(implode(' ', $err));
    $lines = is_array($in['lines'] ?? null) ? array_values($in['lines']) : [];
    $Q = shop_quote($lines, (string) ($in['discount'] ?? ''), $now, (string) ($in['quote_ref'] ?? ''));
    // the customer must see the price they pay: if the page showed a different total, stop and show the new one
    $shown = isset($in['shown_total']) ? (int) $in['shown_total'] : null;
    if ($shown !== null && $shown !== $Q['total']) return ['changed' => true, 'quote' => shop_quote_public($Q)];
    // proofs: every uploaded artwork must be approved (or sent to us to fix / proof first) before paying
    $signed = [];
    foreach ($lines as $i => $l) {
        $mode = (string) ($l['artMode'] ?? 'later');
        $pr = is_array($l['proof'] ?? null) ? $l['proof'] : [];
        if ($mode === 'upload' && !empty($l['uploads']) && !in_array($pr['status'] ?? '', ['approved', 'fix', 'proofFirst'], true))
            throw new RuntimeException('Please check and approve the proof for ' . $Q['lines'][$i]['name'] . ' first.');
        if (($pr['status'] ?? '') === 'approved' && $mode === 'upload' && !empty($l['uploads'])) {
            if (($why = shop_signoff_ok($pr, (array) $l['uploads'])) !== '') throw new RuntimeException($why . ' (' . $Q['lines'][$i]['name'] . ')');
            $signed[$i] = 1; }   // checked against the files before they're moved into the order
    }
    $pdo = shop_db();
    $pdo->beginTransaction();
    do { $tok = rand_token(18); } while (shop_order_by_token($tok));
    $pdo->prepare('INSERT INTO shop_orders (token, status, first, last, email, phone, company, deliver, bill, po, dnotes, updates_ok, items, delivery, discount, disc_code, total, cost, sup_delivery, markup, ip, created, updated)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute([$tok, 'pending', $cu['first'], $cu['last'], $cu['email'], $cu['phone'], $cu['company'], json_encode($d), json_encode($b),
        $s('po', 60), $s('dnotes', 200), (int) !empty($in['updates']), $Q['items'], $Q['delivery'], $Q['discount'], $Q['disc']['code'] ?? '', $Q['total'], $Q['cost'], $Q['sup_delivery'],
        json_encode(shop_cfg()['markup']), client_ip(), $now, $now]);
    $oid = (int) $pdo->lastInsertId();
    $no = 'SMR-P' . (1000 + $oid);
    $pdo->prepare('UPDATE shop_orders SET no = ? WHERE id = ?')->execute([$no, $oid]);
    $dir = private_dir() . '/shop/' . $oid;
    foreach ($Q['lines'] as $i => $q) {
        $l = $lines[$i];
        $mode = in_array($l['artMode'] ?? '', ['upload', 'later', 'design'], true) ? $l['artMode'] : 'later';
        if (shop_noart((string) $q['pid'])) $mode = 'none';   // ready-made (lanyards & ID): nothing to print, so no artwork or proof
        elseif ($mode === 'none') $mode = 'later';
        $files = []; $hashes = [];
        foreach (array_slice((array) ($l['uploads'] ?? []), 0, 10) as $uid) {
            $u = shop_upload_claim((string) $uid, $oid, $dir);
            if ($u) { $files[] = $u; $hashes[] = $u['sha']; }
        }
        if ($mode === 'upload' && !$files) $mode = 'later';
        $pr = is_array($l['proof'] ?? null) ? $l['proof'] : [];
        $proof = $pr ? ['status' => mb_substr((string) ($pr['status'] ?? ''), 0, 20), 'by' => mb_substr(trim((string) ($pr['by'] ?? '')), 0, 80), 'at' => mb_substr((string) ($pr['at'] ?? ''), 0, 40),
            'hash' => mb_substr((string) ($pr['hash'] ?? ''), 0, 80), 'fixes' => array_slice(array_map(function ($x) { return mb_substr(is_string($x) ? $x : json_encode($x), 0, 300); }, (array) ($pr['fixes'] ?? [])), 0, 20),
            'checks' => array_slice((array) ($pr['checks'] ?? []), 0, 10), 'statement' => mb_substr((string) ($pr['statement'] ?? ''), 0, 1200),
            'options' => is_array($pr['options'] ?? null) ? array_map(function ($v) { return mb_substr(is_scalar($v) ? (string) $v : '', 0, 120); }, array_slice($pr['options'], 0, 20, true)) : [],
            'files_sha256' => $hashes, 'ip' => client_ip(), 'received' => $now,
            // approved with points still showing (e.g. a picture that may print soft): their choice, kept with the approval
            'accepted' => array_slice(array_map(function ($x) { return mb_substr(is_string($x) ? $x : '', 0, 200); }, (array) ($pr['accepted'] ?? [])), 0, 20),
            'fixed' => array_slice(array_map(function ($x) { return mb_substr(is_string($x) ? $x : '', 0, 200); }, (array) ($pr['fixed'] ?? [])), 0, 20),
            'lowres' => is_array($pr['lowres'] ?? null) ? ['dpi' => (int) ($pr['lowres']['dpi'] ?? 0), 'accepted' => !empty($pr['lowres']['accepted'])] : null,
            'print' => shop_print_plan($pr['print'] ?? null)] : [];
        // the sign-off record is the server's: its own wording and checks, and only when it was verified against these files
        if ($proof && $proof['status'] === 'approved') {
            if (!empty($signed[$i]) && $mode === 'upload' && $files) $proof = ['statement' => PROOF_STATEMENT, 'checks' => PROOF_CHECKS, 'verified' => 1, 'hash' => strtolower($proof['hash'])] + $proof;
            else $proof['status'] = '';   // an approval that wasn't for an uploaded file counts for nothing
        }
        $print = shop_print_file($l, $proof, $files, $oid, $dir);
        $brief = is_array($l['brief'] ?? null) ? array_map(function ($v) { return is_string($v) ? mb_substr($v, 0, 2000) : (is_array($v) ? array_slice($v, 0, 20) : $v); }, array_slice($l['brief'], 0, 30)) : [];
        $st = $mode === 'none' ? 'to_place' : ($mode === 'design' ? 'design' : ($mode === 'later' ? 'art' : (($proof['status'] ?? '') === 'approved' ? 'to_place' : 'proof')));
        $pdo->prepare('INSERT INTO shop_lines (order_id, n, pid, name, sel, spec, qty, supplier, price_id, days, cutoff, cost, sell, arrive, deadline, art_mode, files, art_hash, proof, brief, status, updated, print_file)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute([$oid, $i + 1, $q['pid'], $q['name'], json_encode($q['sel']), $q['spec'], $q['qty'], $q['supplier'], $q['price_id'], $q['days'],
            $q['cutoff'], $q['cost'], $q['sell'], $q['arrive'], $q['deadline'], $mode, json_encode($files), implode(',', $hashes), json_encode($proof), json_encode($brief), $st, $now, json_encode((object) $print)]);
    }
    $pdo->commit();
    shop_ev($oid, 'Order ' . $no . ' started: ' . shop_money($Q['total']) . ' (cost ' . shop_money($Q['cost'] + $Q['sup_delivery']) . ')');
    return ['order' => shop_order($oid), 'quote' => $Q];
}
/* The print plan saved with an approval (proof.js job.print): where the cut is and how the file was placed, so the
   print file can be checked or made again. Numbers only; anything else is dropped. */
/* What goes to the supplier for an approved line (owner rules 30 Nov): only ever the artwork, cut marked in the PDF boxes.
   - 'original': the customer's own PDF already matches the approved proof (right size, bleed, no refit): sent untouched.
   - 'made': the exact-size file made in the browser from the approved proof (vectors and original pictures kept).
   - 'manual': it couldn't be made there: the owner makes it by hand from the placement, never a soft stand-in. */
function shop_print_file(array $l, array $proof, array $files, int $oid, string $dir): array {
    $plan = $proof['print'] ?? null;
    if (($proof['status'] ?? '') !== 'approved' || !$plan) return [];
    $eff = $plan['eff'] ?? null; $base = ['dpi' => $eff, 'vector' => $eff === null, 'large' => !empty($plan['large']), 'proof_hash' => $proof['hash'] ?? ''];
    if (!empty($l['print_orig']) && !empty($plan['orig']) && count($files) === 1 && preg_match('/\.pdf$/i', $files[0]['name']) && hash_equals((string) $files[0]['sha'], (string) ($proof['hash'] ?? '')))
        return ['kind' => 'original', 'label' => 'Customer\'s file: matches the approved proof'] + $files[0] + $base;
    if (!empty($l['print_upload']) && empty($plan['orig']) && ($u = shop_upload_claim((string) $l['print_upload'], $oid, $dir)))
        return ['kind' => 'made', 'label' => 'Made from the approved proof (exact size with bleed)'] + $u + $base;
    return ['kind' => 'manual', 'label' => 'Make the print file by hand from the customer\'s file', 'why' => mb_substr((string) ($l['print_manual'] ?? ''), 0, 160),
        'how' => array_values(array_filter(array_map(function ($p) { return $p['how'] ?? ''; }, $plan['pages'])))] + $base;
}
function shop_print_plan($p): ?array {
    if (!is_array($p) || !is_array($p['pages'] ?? null) || !is_array($p['mm'] ?? null) || count($p['mm']) !== 2) return null;
    $n4 = function ($a) { $a = array_values(array_slice((array) $a, 0, 4)); return count($a) === 4 ? array_map(function ($v) { return round(max(-5, min(5, (float) $v)), 5); }, $a) : null; };
    $pages = [];
    foreach (array_slice($p['pages'], 0, 64) as $pg) { if (!is_array($pg) || !($a = $n4($pg['a'] ?? null)) || !($t = $n4($pg['t'] ?? null))) continue;
        $pages[] = ['f' => max(0, (int) ($pg['f'] ?? 0)), 'p' => max(0, (int) ($pg['p'] ?? 0)), 'k' => preg_replace('/[^a-z]/', '', mb_substr((string) ($pg['k'] ?? ''), 0, 8)), 'r' => (int) !empty($pg['r']), 'a' => $a, 't' => $t,
            'd' => isset($pg['d']) && $pg['d'] !== null ? max(1, min(5000, (int) $pg['d'])) : null, 'how' => mb_substr(preg_replace('/[\x00-\x1f<>]/', '', (string) ($pg['how'] ?? '')), 0, 300)]; }
    if (!$pages) return null;
    return ['v' => 1, 'mm' => [round((float) $p['mm'][0], 2), round((float) $p['mm'][1], 2)], 'bleed' => round(max(0, min(60, (float) ($p['bleed'] ?? 3))), 2),
        'shape' => ($p['shape'] ?? '') === 'circle' ? 'circle' : 'rect', 'orig' => !empty($p['orig']), 'large' => !empty($p['large']),
        'eff' => isset($p['eff']) && $p['eff'] !== null ? max(1, min(5000, (int) $p['eff'])) : null, 'hash' => preg_replace('/[^a-f0-9]/', '', mb_substr((string) ($p['hash'] ?? ''), 0, 64)), 'pages' => $pages];
}
function shop_quote_public(array $Q): array {
    return ['lines' => array_map(function ($l) { return ['i' => $l['i'], 'name' => $l['name'], 'qty' => $l['qty'], 'sell' => $l['sell'], 'arrive' => $l['arrive'], 'deadline' => $l['deadline'], 'late' => $l['late']]; }, $Q['lines']),
        'items' => $Q['items'], 'delivery' => $Q['delivery'], 'discount' => $Q['discount'], 'disc' => $Q['disc'] ? ['code' => $Q['disc']['code'], 'off' => $Q['disc']['off'], 'why' => $Q['disc']['why'] ?? '', 'min' => $Q['disc']['min'] ?? 0, 'note' => $Q['disc']['note'] ?? ''] : null,
        'total' => $Q['total'], 'payable' => !shop_payable()];
}

/* ---------------- uploads (artwork, before or after paying) ---------------- */
function shop_up_dir(): string { $d = private_dir() . '/shop/up'; if (!is_dir($d)) @mkdir($d, 0750, true); return $d; }
function shop_upload(string $id): ?array { if (!preg_match('/^[A-Za-z0-9_-]{20,40}$/', $id)) return null; $st = shop_db()->prepare('SELECT * FROM shop_uploads WHERE id = ?'); $st->execute([$id]); return $st->fetch() ?: null; }
function shop_up_ok_name(string $n): bool { return (bool) preg_match('/\.(pdf|jpe?g|png|tiff?|ai|eps|psd|svg|zip)$/i', $n); }
function shop_up_start(string $name, int $size, string $mime): string {
    $name = mb_substr(preg_replace('/[^\pL\pN ._()-]+/u', '_', basename($name)), 0, 120) ?: 'artwork';
    if (!shop_up_ok_name($name)) throw new RuntimeException('Please upload a PDF, JPG, PNG, TIFF, AI, EPS, PSD, SVG or ZIP file.');
    if ($size <= 0 || $size > SHOP_UP_MAX) throw new RuntimeException('Files can be up to 200 MB.');
    // storage caps for files not (yet) part of an order: per visitor per hour, and in total (tester 1 Dec)
    if (random_int(1, 10) === 1) shop_up_sweep();
    $st = shop_db()->prepare('SELECT COALESCE(SUM(size), 0) FROM shop_uploads WHERE order_id = 0 AND ip = ? AND created > ?'); $st->execute([client_ip(), now() - 3600]);
    if ((int) $st->fetchColumn() + $size > SHOP_UP_IP_HOUR) throw new RuntimeException('That\'s a lot of uploading in one go. Please try again in an hour, or email us your files.');
    if ((int) shop_db()->query('SELECT COALESCE(SUM(size), 0) FROM shop_uploads WHERE order_id = 0')->fetchColumn() + $size > SHOP_UP_TOTAL) throw new RuntimeException('We\'re busy receiving files right now. Please try again a little later.');
    $id = rand_token(18);
    shop_db()->prepare('INSERT INTO shop_uploads (id, created, ip, name, mime, size) VALUES (?,?,?,?,?,?)')->execute([$id, now(), client_ip(), $name, mb_substr($mime, 0, 80), $size]);
    return $id;
}
function shop_up_chunk(string $id, int $offset, string $data): int {
    $u = shop_upload($id);
    if (!$u || (int) $u['done'] || (int) $u['order_id']) throw new RuntimeException('Upload not found.');
    if ($offset !== (int) $u['got']) throw new RuntimeException('Upload out of step.', 409);
    if (strlen($data) === 0 || strlen($data) > SHOP_CHUNK || $offset + strlen($data) > (int) $u['size']) throw new RuntimeException('Bad piece.');
    $f = shop_up_dir() . '/' . $id . '.part';
    file_put_contents($f, $data, FILE_APPEND | LOCK_EX);
    $got = $offset + strlen($data);
    shop_db()->prepare('UPDATE shop_uploads SET got = ? WHERE id = ?')->execute([$got, $id]);
    return $got;
}
function shop_up_finish(string $id, string $sha): array {
    $u = shop_upload($id);
    if (!$u || (int) $u['got'] !== (int) $u['size']) throw new RuntimeException('The upload didn\'t finish. Please try again.');
    $f = shop_up_dir() . '/' . $id . '.part';
    $real = hash_file('sha256', $f);
    if ($sha !== '' && !hash_equals($real, strtolower($sha))) { @unlink($f); shop_db()->prepare('DELETE FROM shop_uploads WHERE id = ?')->execute([$id]); throw new RuntimeException('The file arrived damaged. Please try again.'); }
    $head = (string) file_get_contents($f, false, null, 0, 8);
    $ext = strtolower(pathinfo($u['name'], PATHINFO_EXTENSION));
    $sig = ['pdf' => "%PDF", 'png' => "\x89PNG", 'jpg' => "\xFF\xD8\xFF", 'jpeg' => "\xFF\xD8\xFF"];
    if (isset($sig[$ext]) && strpos($head, $sig[$ext]) !== 0) { @unlink($f); shop_db()->prepare('DELETE FROM shop_uploads WHERE id = ?')->execute([$id]); throw new RuntimeException('That file isn\'t a real ' . strtoupper($ext) . '. Please export it again.'); }
    shop_db()->prepare('UPDATE shop_uploads SET done = 1, sha = ?, path = ? WHERE id = ?')->execute([$real, $f, $id]);
    return ['id' => $id, 'sha' => $real, 'size' => (int) $u['size'], 'name' => $u['name']];
}
/* Moves a finished upload into the order's folder. */
function shop_upload_claim(string $id, int $oid, string $dir): ?array {
    $u = shop_upload($id);
    if (!$u || !(int) $u['done'] || ((int) $u['order_id'] && (int) $u['order_id'] !== $oid) || !is_file($u['path'])) return null;
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $dest = $dir . '/' . substr($u['sha'], 0, 12) . '-' . $u['name'];
    if (!@rename($u['path'], $dest)) { if (!@copy($u['path'], $dest)) return null; @unlink($u['path']); }
    shop_db()->prepare('UPDATE shop_uploads SET order_id = ?, path = ? WHERE id = ?')->execute([$oid, $dest, $id]);
    return ['name' => $u['name'], 'file' => basename($dest), 'size' => (int) $u['size'], 'sha' => $u['sha'], 'at' => now()];
}
function shop_up_sweep(): void {   // unfinished uploads go after 6 hours, finished but never ordered after 2 days
    $st = shop_db()->prepare('SELECT * FROM shop_uploads WHERE order_id = 0 AND (created < ? OR (done = 0 AND created < ?))'); $st->execute([now() - 2 * 86400, now() - 6 * 3600]);
    foreach ($st->fetchAll() as $u) { @unlink(shop_up_dir() . '/' . $u['id'] . '.part'); shop_db()->prepare('DELETE FROM shop_uploads WHERE id = ?')->execute([$u['id']]); }
}

/* ---------------- Stripe (no webhook: sessions are checked on return and in the tick) ---------------- */
function shop_stripe(string $method, string $path, array $data = []): array {
    if (!empty($GLOBALS['SHOP_STRIPE_FAKE']) && is_callable($GLOBALS['SHOP_STRIPE_FAKE'])) return ($GLOBALS['SHOP_STRIPE_FAKE'])($method, $path, $data);
    $key = shop_stripe_key();
    if ($key === '') throw new RuntimeException('Card payments are not set up yet.');
    $body = http_build_query($data);
    $url = 'https://api.stripe.com/v1/' . $path . ($method === 'GET' && $body !== '' ? '?' . $body : '');
    $c = curl_init($url);
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 25, CURLOPT_USERPWD => $key . ':', CURLOPT_CUSTOMREQUEST => $method]);
    if ($method !== 'GET') curl_setopt($c, CURLOPT_POSTFIELDS, $body);
    $res = curl_exec($c); $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE); curl_close($c);
    $j = json_decode((string) $res, true) ?: [];
    if ($code < 200 || $code >= 300) throw new RuntimeException('Stripe: ' . ($j['error']['message'] ?? 'no answer'));
    return $j;
}
function shop_checkout(array $o): string {
    $lines = shop_lines((int) $o['id']); $d = [];
    $d['mode'] = 'payment';
    $k = 0;
    foreach ($lines as $l) {
        $d["line_items[$k][quantity]"] = 1;
        $d["line_items[$k][price_data][currency]"] = 'gbp';
        $d["line_items[$k][price_data][unit_amount]"] = (int) $l['sell'];
        $d["line_items[$k][price_data][product_data][name]"] = mb_substr($l['name'] . ' × ' . number_format((int) $l['qty']), 0, 120);
        $d["line_items[$k][price_data][product_data][description]"] = mb_substr(shop_spec_readable($l['spec'], ' · '), 0, 200);
        $k++;
    }
    if ((int) $o['delivery'] > 0) {
        $d["line_items[$k][quantity]"] = 1; $d["line_items[$k][price_data][currency]"] = 'gbp'; $d["line_items[$k][price_data][unit_amount]"] = (int) $o['delivery'];
        $d["line_items[$k][price_data][product_data][name]"] = 'Delivery';
    }
    if ((int) $o['discount'] > 0) {   // one-off coupon for the exact discount, so Stripe's total matches ours
        $cp = shop_stripe('POST', 'coupons', ['amount_off' => (int) $o['discount'], 'currency' => 'gbp', 'duration' => 'once', 'name' => mb_substr('Discount ' . $o['disc_code'], 0, 40), 'max_redemptions' => 1]);
        $d['discounts[0][coupon]'] = (string) $cp['id'];
    }
    $d += ['customer_email' => $o['email'], 'client_reference_id' => $o['no'], 'metadata[order]' => $o['no'], 'payment_intent_data[description]' => 'SMR print order ' . $o['no'],
        'payment_intent_data[metadata][order]' => $o['no'],
        'success_url' => shop_host() . '/shop/api.php?a=back&k=' . $o['token'] . '&sid={CHECKOUT_SESSION_ID}', 'cancel_url' => shop_host() . '/shop/#/checkout/4', 'expires_at' => now() + 3600];
    $s = shop_stripe('POST', 'checkout/sessions', $d);
    if ((int) ($s['amount_total'] ?? $o['total']) !== (int) $o['total']) throw new RuntimeException('The card total didn\'t match the order total. Nothing was charged.');
    shop_db()->prepare('UPDATE shop_orders SET stripe_sess = ?, updated = ? WHERE id = ?')->execute([(string) $s['id'], now(), (int) $o['id']]);
    return (string) $s['url'];
}
/* Returns true when the order has just been marked paid. */
function shop_check_paid(array $o): bool {
    if ($o['status'] !== 'pending' || $o['stripe_sess'] === '') return false;
    try { $s = shop_stripe('GET', 'checkout/sessions/' . rawurlencode($o['stripe_sess'])); } catch (Throwable $e) { return false; }
    if (($s['payment_status'] ?? '') !== 'paid') return false;
    // Stripe's paid amount and currency must match the order exactly; otherwise the order is NOT marked paid: it waits as 'check'
    // (no invoice, no "paid" email) and the owner is told, until he has looked in Stripe and marks it paid or refunds it
    $amt = (int) ($s['amount_total'] ?? -1); $cur = strtolower((string) ($s['currency'] ?? ''));
    if ($amt !== (int) $o['total'] || $cur !== 'gbp') {
        $now = now();
        shop_db()->prepare("UPDATE shop_orders SET status = 'check', stripe_pi = ?, updated = ? WHERE id = ? AND status = 'pending'")->execute([(string) ($s['payment_intent'] ?? ''), $now, (int) $o['id']]);
        shop_ev((int) $o['id'], '⚠️ Payment needs checking: Stripe says ' . ($cur === 'gbp' ? shop_money($amt) : $amt . ' ' . strtoupper($cur ?: '?')) . ' was paid, the order total is ' . shop_money((int) $o['total']) . '. Not marked paid: check it in Stripe, then mark it paid or refund it.');
        shop_push('⚠️ Shop payment needs checking', $o['no'] . ': Stripe amount or currency does not match the order. Check it in Stripe.', 'shop-mis-' . $o['id']);
        return false;
    }
    shop_mark_paid((int) $o['id'], (string) ($s['payment_intent'] ?? ''));
    return true;
}
function shop_mark_paid(int $oid, string $pi = '', bool $checked = false): void {   // $checked: the owner confirmed a 'check' order in Stripe
    $o = shop_order($oid); if (!$o || !($o['status'] === 'pending' || ($checked && $o['status'] === 'check'))) return;
    if ($pi === '') $pi = (string) $o['stripe_pi'];
    $now = now();
    shop_db()->prepare("UPDATE shop_orders SET status = 'paid', paid_at = ?, stripe_pi = ?, updated = ? WHERE id = ?")->execute([$now, $pi, $now, $oid]);
    $o = shop_order($oid);
    if ($o['disc_code'] !== '') { $c = shop_cfg(); if (isset($c['discounts'][$o['disc_code']])) { $c['discounts'][$o['disc_code']]['uses'] = (int) ($c['discounts'][$o['disc_code']]['uses'] ?? 0) + 1; shop_cfg_save($c); } }
    shop_ev($oid, '💷 Paid by card: ' . shop_money((int) $o['total']));
    $lines = shop_lines($oid);
    $toPlace = count(array_filter($lines, function ($l) { return $l['status'] === 'to_place'; }));
    shop_push('🛒 New print order ' . $o['no'] . ': ' . shop_money((int) $o['total']), trim($o['first'] . ' ' . $o['last']) . ' · ' . count($lines) . ' item' . (count($lines) > 1 ? 's' : '') . ($toPlace ? ' · ' . $toPlace . ' ready to place' : ''), 'shop-new-' . $oid);
    try { shop_invoice($o); } catch (Throwable $e) { shop_ev($oid, 'Invoice not made: ' . $e->getMessage()); }
    shop_kv_set('mailed-' . $oid, shop_email_tpl($o, 'received') ? '1' : '');   // the order page only says "we've emailed a copy" when one went
    foreach ($lines as $l) if (in_array($l['status'], ['art', 'design'], true) && $l['art_mode'] === 'design') shop_brief_lead($o, $l);
}
function shop_refund(array $o, int $amount, string $why): array {
    if ($o['stripe_pi'] === '') throw new RuntimeException('No card payment found for this order.');
    $left = (int) $o['total'] - (int) $o['refunded'];
    if ($amount <= 0 || $amount > $left) throw new RuntimeException('You can refund up to ' . shop_money($left) . '.');
    $r = shop_stripe('POST', 'refunds', ['payment_intent' => $o['stripe_pi'], 'amount' => $amount, 'reason' => 'requested_by_customer', 'metadata[order]' => $o['no'], 'metadata[why]' => mb_substr($why, 0, 200)]);
    $ref = (int) $o['refunded'] + $amount;
    shop_db()->prepare('UPDATE shop_orders SET refunded = ?, status = ?, updated = ? WHERE id = ?')->execute([$ref, $ref >= (int) $o['total'] ? 'refunded' : $o['status'], now(), (int) $o['id']]);
    shop_ev((int) $o['id'], 'Refunded ' . shop_money($amount) . ($why !== '' ? ': ' . $why : '') . ' (Stripe ' . ($r['status'] ?? '?') . ')', 0, 'owner');
    return $r;
}

/* ---------------- invoices + leads (existing SMR Admin systems) ---------------- */
function shop_invoice(array $o): int {
    require_once __DIR__ . '/jobs.php'; require_once __DIR__ . '/clients.php';
    $d = json_decode($o['deliver'], true) ?: []; $b = json_decode($o['bill'], true) ?: $d;
    $name = $o['company'] !== '' ? $o['company'] : trim($o['first'] . ' ' . $o['last']);
    $cid = cl_upsert(['name' => $name, 'person' => trim($o['first'] . ' ' . $o['last']), 'phone' => $o['phone'], 'email' => $o['email']], 'shop');
    $items = [];
    foreach (shop_lines((int) $o['id']) as $l) $items[] = ['d' => $l['name'] . ' × ' . number_format((int) $l['qty']) . ' (' . shop_spec_readable($l['spec'], ', ') . ')', 'q' => 1, 'p' => (int) $l['sell']];
    if ((int) $o['delivery']) $items[] = ['d' => 'Delivery', 'q' => 1, 'p' => (int) $o['delivery']];
    if ((int) $o['discount']) $items[] = ['d' => 'Discount ' . $o['disc_code'], 'q' => 1, 'p' => -(int) $o['discount']];
    $id = inv_make(['client_id' => $cid, 'client' => $name, 'person' => trim($o['first'] . ' ' . $o['last']), 'phone' => $o['phone'], 'email' => $o['email'],
        'address' => implode(', ', array_filter([$b['line1'] ?? '', $b['line2'] ?? '', $b['town'] ?? '', $b['postcode'] ?? ''])), 'title' => 'Print order ' . $o['no'] . ($o['po'] !== '' ? ' · PO ' . $o['po'] : ''),
        'items' => $items, 'total' => (int) $o['total'], 'paid_at' => (int) $o['paid_at'] ?: now(), 'method' => 'card', 'src' => 'shop', 'src_id' => (int) $o['id']]);
    shop_db()->prepare('UPDATE shop_orders SET invoice_id = ? WHERE id = ?')->execute([$id, (int) $o['id']]);
    return $id;
}
function shop_invoice_url(array $o): string {
    if (!(int) $o['invoice_id']) return '';
    require_once __DIR__ . '/jobs.php'; require_once __DIR__ . '/clients.php';
    $i = inv_get((int) $o['invoice_id']); return $i ? inv_url($i) : '';
}
/* Design-service requests become leads in SMR Admin → Leads (with a push). */
function shop_lead(array $f): int {
    require_once __DIR__ . '/jobs.php'; require_once __DIR__ . '/clients.php';
    $pdo = cl_db(); $now = now();
    $pdo->prepare('INSERT INTO leads (name, business, phone, email, area, what, value, source, status, next_at, next_what, notes, via, created, updated) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([mb_substr($f['name'] ?? '', 0, 80), mb_substr($f['business'] ?? '', 0, 120), mb_substr($f['phone'] ?? '', 0, 30), mb_substr($f['email'] ?? '', 0, 160), 'graphics',
            mb_substr($f['what'] ?? 'Design request', 0, 200), 0, 'Print shop', 'new', $now + 3600, $f['next'] ?? 'Reply to their design request', mb_substr($f['notes'] ?? '', 0, 4000), 'shop', $now, $now]);
    $id = (int) $pdo->lastInsertId();
    try { push_all(($f['push'] ?? '🎨 Design request: ') . (($f['business'] ?? '') ?: ($f['name'] ?? '') ?: 'shop visitor'), mb_substr($f['what'] ?? '', 0, 120), '/demo-admin/#leads', 'shop-lead-' . $id); } catch (Throwable $e) {}
    return $id;
}
function shop_brief_text(array $b): string {
    $L = ['mode' => 'Wants', 'purpose' => 'What it\'s for', 'business' => 'Business', 'front' => 'Front wording', 'back' => 'Back wording', 'contact' => 'Contact details on it', 'colours' => 'Colours',
        'examples' => 'Examples they like', 'deadline' => 'Needed by', 'notes' => 'Notes', 'ideas' => 'Our check suggested', 'current' => 'Their current files'];
    $t = [];
    foreach ($b as $k => $v) { if ($v === '' || $v === [] || $v === null) continue; $t[] = ($L[$k] ?? ucfirst((string) $k)) . ': ' . (is_array($v) ? implode('; ', array_map(function ($x) { return is_string($x) ? $x : json_encode($x); }, $v)) : ($k === 'mode' ? ($v === 'improve' ? 'improve their design' : 'a new design') : $v)); }
    return implode("\n", $t);
}
function shop_brief_lead(array $o, array $l): void {
    $b = json_decode($l['brief'], true) ?: [];
    $id = shop_lead(['name' => trim($o['first'] . ' ' . $o['last']), 'business' => $o['company'] ?: (string) ($b['business'] ?? ''), 'phone' => $o['phone'], 'email' => $o['email'],
        'what' => 'Design for ' . $l['name'] . ' (order ' . $o['no'] . ')', 'notes' => $l['spec'] . "\n\n" . shop_brief_text($b) . "\n\nOrder: " . shop_order_url($o)]);
    shop_ev((int) $o['id'], 'Design request sent to Leads (#' . $id . ')', (int) $l['id']);
}

/* ---------------- customer emails (from the SMR mailbox) ---------------- */
function shop_email(array $o, string $subject, string $text): bool {
    if (!(int) shop_cfg()['email_customers'] || !filter_var((string) $o['email'], FILTER_VALIDATE_EMAIL)) return false;
    if (!empty($GLOBALS['SHOP_MAIL_FAKE'])) { $GLOBALS['SHOP_MAIL_SENT'][] = [$o['email'], $subject, $text]; shop_ev((int) $o['id'], 'Email sent: ' . $subject); return true; }
    $cfg = mail_cfg(); if (!$cfg) { shop_ev((int) $o['id'], 'Email not sent (mailbox not set up): ' . $subject); return false; }
    try { [$msg] = mail_build($cfg, [$o['email']], [], $subject, $text); smtp_send($cfg, [$o['email']], $msg); shop_ev((int) $o['id'], 'Email sent: ' . $subject); return true; }
    catch (Throwable $e) { shop_ev((int) $o['id'], 'Email failed: ' . $e->getMessage()); return false; }
}
function shop_fdate(string $ymd): string { $t = strtotime($ymd); return $t ? date('l j F', $t) : $ymd; }
/* Ready-written messages. Kinds: received, proof (we need their artwork / approval), remind (still waiting for it), dispatched, delayed. */
function shop_msg(array $o, string $kind, array $x = []): array {
    $hi = 'Hi ' . ($o['first'] !== '' ? $o['first'] : 'there') . ',';
    $link = shop_order_url($o); $sig = "\n\nThanks,\nSummar\nSMR Graphics & Print\n" . shop_contact_line();
    $lines = shop_lines((int) $o['id']);
    $list = implode("\n", array_map(function ($l) { $pp = shop_product((string) $l['pid']); $ct = $pp ? shop_colour_txt($pp, json_decode((string) $l['sel'], true) ?: []) : ''; return '• ' . $l['name'] . ($ct !== '' ? ' (' . $ct . ')' : '') . ' × ' . number_format((int) $l['qty']) . ' · ' . (($l['new_arrive'] ?: $l['arrive']) && in_array($l['status'], ['to_place', 'placed', 'printing', 'dispatched'], true) ? 'arriving ' . shop_fdate($l['new_arrive'] ?: $l['arrive']) : SHOP_LINE_ST[$l['status']] ?? ''); }, $lines));
    switch ($kind) {
        case 'received':
            $need = array_filter($lines, function ($l) { return in_array($l['status'], ['art', 'proof'], true); });
            $inv = shop_invoice_url($o);
            return ['Your SMR print order ' . $o['no'], $hi . "\n\nThank you for your order. We've got it and your payment of " . shop_money((int) $o['total']) . " has gone through.\n\n" . $list
                . ($need ? "\n\nWe still need something from you before we can print. Please open your order to upload your artwork or approve your proof:\n" . $link : "\n\nYou can follow your order here:\n" . $link)
                . ($inv ? "\n\nYour invoice: " . $inv : '') . $sig];
        case 'proof':
            $l = $x['line'] ?? null;
            return ['Your proof for order ' . $o['no'] . ' is ready', $hi . "\n\nYour proof" . ($l ? ' for ' . $l['name'] : '') . " is ready. Please check it carefully and approve it here:\n" . $link
                . "\n\nNothing is printed until you approve it, and your delivery date starts from then." . $sig];
        case 'remind':
            $l = $x['line'] ?? null; $art = $l && $l['status'] === 'art';
            return ['Reminder: order ' . $o['no'] . ' is waiting for you', $hi . "\n\nJust a reminder: " . ($l ? 'your ' . $l['name'] : 'your order') . ($art ? ' is waiting for your artwork' : ' is waiting for you to approve your proof') . ". Nothing is printed until you approve it, and your delivery date starts from then.\n\n"
                . ($art ? 'Upload your file here:' : 'Check and approve it here:') . "\n" . $link . "\n\nIf you need a hand, just reply to this email" . (shop_contact()['whatsapp'] !== '' ? ' or message me on WhatsApp' : '') . "." . $sig];
        case 'dispatched':
            $l = $x['line'] ?? null; $tr = trim((string) ($x['tracking'] ?? ($l['tracking'] ?? '')));
            return ['Your order ' . $o['no'] . ' is on its way', $hi . "\n\nGood news: " . ($l ? 'your ' . $l['name'] : 'your order') . " has been dispatched" . ($l && ($l['new_arrive'] ?: $l['arrive']) ? ' and should arrive on ' . shop_fdate($l['new_arrive'] ?: $l['arrive']) : '') . '.'
                . ($tr !== '' ? "\n\nTracking: " . $tr : '') . "\n\nYour order: " . $link . $sig];
        case 'delayed':
            $l = $x['line'] ?? null; $when = (string) ($x['date'] ?? '');
            return ['An update on your order ' . $o['no'], $hi . "\n\nI'm sorry: " . ($l ? 'your ' . $l['name'] : 'your order') . " has been held up at the print works" . ($when !== '' ? ' and will now arrive on ' . shop_fdate($when) : '') . '.'
                . (trim((string) ($x['why'] ?? '')) !== '' ? "\n\n" . trim((string) $x['why']) : '') . "\n\nIf the new date doesn't work for you, just reply to this email" . (shop_contact()['whatsapp'] !== '' ? ' or message me on WhatsApp' : '') . " and I'll sort it out.\n\nYour order: " . $link . $sig];
    }
    return ['', ''];
}
function shop_email_tpl(array $o, string $kind, array $x = []): bool { [$s, $t] = shop_msg($o, $kind, $x); return $s !== '' && shop_email($o, $s, $t); }
function shop_wa(array $o, string $text): string { $p = preg_replace('/\D/', '', $o['phone']); if (strpos($p, '0') === 0) $p = '44' . substr($p, 1); return 'https://wa.me/' . $p . '?text=' . rawurlencode($text); }

/* ---------------- the free spelling & grammar check (Claude Sonnet via demo-lib/ai.php) ---------------- */
function shop_dataurl_jpeg(string $u, int $max = 6000000): ?string {
    if (!preg_match('#^data:image/(jpeg|png);base64,([A-Za-z0-9+/=]+)$#', $u, $m)) return null;
    $b = base64_decode($m[2], true);
    if ($b === false || strlen($b) > $max) return null;
    if ($m[1] === 'jpeg' && strpos($b, "\xFF\xD8\xFF") !== 0) return null;
    if ($m[1] === 'png' && strpos($b, "\x89PNG") !== 0) return null;
    return $m[1] . ':' . base64_encode($b);
}
function shop_proofread(array $in): array {
    $hash = preg_replace('/[^a-f0-9]/i', '', (string) ($in['hash'] ?? '')); $page = max(1, (int) ($in['page'] ?? 1));
    $ck = 'pr:' . substr($hash, 0, 64) . ':' . $page;
    if ($hash !== '' && ($hit = shop_kv($ck)) !== '') { $j = json_decode($hit, true); if (is_array($j)) return $j + ['cached' => true]; }
    $c = shop_cfg(); $mon = date('Y-m');
    if ((float) shop_kv('pr-spent-' . $mon, '0') >= (float) $c['proof_cap']) return ['ok' => false, 'why' => 'cap'];
    $img = function ($u) { $x = shop_dataurl_jpeg((string) $u); if (!$x) return null; [$t, $d] = explode(':', $x, 2); return ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => 'image/' . $t, 'data' => $d]]; };
    $full = $img($in['full'] ?? ''); if (!$full) return ['ok' => false, 'why' => 'image'];
    $content = [['type' => 'text', 'text' => 'Image 0: the whole page.'], $full];
    $tiles = [];
    foreach (array_slice((array) ($in['tiles'] ?? []), 0, 4) as $i => $t) {
        $b = $img($t['img'] ?? ''); if (!$b) continue;
        $tiles[$i + 1] = ['x' => (float) ($t['x'] ?? 0), 'y' => (float) ($t['y'] ?? 0), 'w' => (float) ($t['w'] ?? 1), 'h' => (float) ($t['h'] ?? 1)];
        $content[] = ['type' => 'text', 'text' => 'Image ' . ($i + 1) . ': a closer look at part of the same page (for small print).'];
        $content[] = $b;
    }
    $prod = mb_substr((string) ($in['product'] ?? ''), 0, 80); $size = mb_substr((string) ($in['size'] ?? ''), 0, 40);
    $content[] = ['type' => 'text', 'text' => "This is page $page of a customer's artwork for printing ($prod, $size). Read every word, including small print.\n"
        . "Report ONLY real mistakes: spelling, grammar, missing or repeated words, UK phone numbers with the wrong number of digits (mobiles 07 + 9 digits; landlines 01/02 + 9 or 10 digits), email or web addresses that look broken, prices or dates that don't add up or contradict each other.\n"
        . "Leave alone: brand and business names, people's names, slang, stylised wording, and Urdu, Arabic, Punjabi, Bengali or other transliterated words. If some text is too small or blurry to read for sure, list it as unclear instead of guessing.\n"
        . "For each problem give the image number it is in and a box around the words, as fractions (0-1) of that image: [x, y, width, height].\n"
        . 'Answer with JSON only: {"issues":[{"img":0,"box":[x,y,w,h],"found":"exact words","fix":"corrected words","why":"Spelling|Grammar|Phone number|Email|Web address|Price|Date|Missing word|Repeated word"}],"unclear":[{"img":0,"box":[x,y,w,h],"note":"short note"}]}. Empty lists if nothing is wrong.'];
    require_once __DIR__ . '/ai.php';
    $cost = 0.0;
    try {
        if (!empty($GLOBALS['SHOP_AI_FAKE'])) { $raw = ($GLOBALS['SHOP_AI_FAKE'])($content); $cost = 0.01; }
        else $raw = ai_call($content, 1500, 'You are a careful British English proof-reader for a print shop. You only report real, certain mistakes.', 'claude-sonnet-5-5', $cost);
    } catch (Throwable $e) { return ['ok' => false, 'why' => 'ai']; }
    shop_kv_set('pr-spent-' . $mon, (string) ((float) shop_kv('pr-spent-' . $mon, '0') + (float) $cost));
    shop_kv_set('pr-n-' . $mon, (string) ((int) shop_kv('pr-n-' . $mon, '0') + 1));
    $j = preg_match('/\{.*\}/s', (string) $raw, $m) ? json_decode($m[0], true) : null;
    if (!is_array($j)) return ['ok' => false, 'why' => 'parse'];
    $toPage = function ($it) use ($tiles) {
        $bx = array_map('floatval', array_slice((array) ($it['box'] ?? [0, 0, 0, 0]), 0, 4)) + [0, 0, 0, 0];
        $bx = array_map(function ($v) { return max(0, min(1, $v)); }, $bx);
        $t = $tiles[(int) ($it['img'] ?? 0)] ?? null;
        if ($t) $bx = [$t['x'] + $bx[0] * $t['w'], $t['y'] + $bx[1] * $t['h'], $bx[2] * $t['w'], $bx[3] * $t['h']];
        return array_map(function ($v) { return round($v, 4); }, $bx);
    };
    $issues = []; $seen = [];
    foreach (array_slice((array) ($j['issues'] ?? []), 0, 25) as $it) {
        $f = mb_substr(trim((string) ($it['found'] ?? '')), 0, 120); $fx = mb_substr(trim((string) ($it['fix'] ?? '')), 0, 120);
        if ($f === '' || $f === $fx || isset($seen[mb_strtolower($f . '|' . $fx)])) continue;   // tiles overlap: same mistake once
        $seen[mb_strtolower($f . '|' . $fx)] = 1;
        $issues[] = ['box' => $toPage($it), 'found' => $f, 'fix' => $fx, 'why' => mb_substr((string) ($it['why'] ?? 'Spelling'), 0, 30)];
    }
    $unclear = [];
    foreach (array_slice((array) ($j['unclear'] ?? []), 0, 8) as $it) $unclear[] = ['box' => $toPage($it), 'note' => mb_substr((string) ($it['note'] ?? ''), 0, 120)];
    $res = ['ok' => true, 'issues' => $issues, 'unclear' => $unclear];
    if ($hash !== '') shop_kv_set($ck, json_encode($res));
    return $res;
}

/* ---------------- supplier inbox (#60): a mailbox SMR uses for supplier orders ---------------- */
function shop_box_cfg(): ?array {
    $b = shop_cfg()['box'];
    if (($b['host'] ?? '') === '' || ($b['email'] ?? '') === '' || ($b['pass'] ?? '') === '') return null;
    return ['host' => $b['host'], 'email' => $b['email'], 'password' => mail_decrypt($b['pass'])];
}
function shop_mail_kind(string $t): string {
    $t = mb_strtolower($t);
    if (preg_match('/\b(delay(ed)?|behind schedule|later than (expected|planned)|unfortunately|apologi[sz]e|backlog|held up|missed (the )?(dispatch|deadline))\b/', $t)) return 'delay';
    if (preg_match('/\b(problem|issue with (your )?(artwork|file)|unable to|can ?not|query|on hold|rejected|action required|please (re)?upload|resolution|low[- ]res)\b/', $t)) return 'problem';
    if (preg_match('/\b(dispatched|despatched|shipped|on its way|out for delivery|tracking)\b/', $t)) return 'dispatch';
    if (preg_match('/\b(delivered)\b/', $t)) return 'delivered';
    if (preg_match('/\bproof\b/', $t)) return 'proof';
    if (preg_match('/\b(order (confirmation|received|confirmed)|thank you for your order|we\'ve received your order)\b/', $t)) return 'confirm';
    return 'other';
}
function shop_tracking(string $t): string {
    if (preg_match('#https?://[^\s"<>]*(track|dpd|parcelforce|royalmail|ups|dhl|evri|yodel|apc)[^\s"<>]*#i', $t, $m)) return rtrim($m[0], '.,)');
    if (preg_match('/\b(\d{14})\b/', $t, $m)) return 'DPD ' . $m[1];
    if (preg_match('/\b([A-Z]{2}\d{9}GB)\b/', $t, $m)) return $m[1];
    return '';
}
/* Matches one supplier email to an order line: by the supplier's order number we saved, else by our order number (SMR-P1234) used as the reference. */
function shop_mail_match(string $text): array {
    $pdo = shop_db();
    foreach ($pdo->query("SELECT l.id, l.order_id, l.sup_no FROM shop_lines l WHERE l.sup_no != '' AND l.status NOT IN ('delivered','cancelled')")->fetchAll() as $l)
        if (strlen($l['sup_no']) >= 4 && stripos($text, $l['sup_no']) !== false) return [(int) $l['order_id'], (int) $l['id']];
    if (preg_match_all('/SMR-?P(\d{4,7})/i', $text, $m)) foreach ($m[1] as $n) {
        $o = $pdo->prepare('SELECT id FROM shop_orders WHERE no = ?'); $o->execute(['SMR-P' . $n]); if ($oid = (int) $o->fetchColumn()) return [$oid, 0];
    }
    return [0, 0];
}
function shop_mail_supplier(string $from): string {
    $dom = strtolower(substr(strrchr($from, '@') ?: '', 1));
    foreach (SHOP_SUPPLIERS as $k => $s) foreach ($s['domains'] as $d) if ($dom === $d || substr($dom, -strlen('.' . $d)) === '.' . $d) return $k;
    return '';
}
/* Files one email (used by the inbox sync and the tests). */
function shop_mail_file(int $uid, string $from, string $subject, string $body, int $at): ?int {
    $sup = shop_mail_supplier($from);
    if ($sup === '') return null;   // only supplier emails
    $text = $subject . "\n" . $body;
    $kind = shop_mail_kind($text);
    [$oid, $lid] = shop_mail_match($text);
    if ($oid && !$lid) { $ls = array_values(array_filter(shop_lines($oid), function ($l) use ($sup) { return $l['supplier'] === $sup && !in_array($l['status'], ['delivered', 'cancelled'], true); })); if (count($ls) === 1) $lid = (int) $ls[0]['id']; }
    $tr = in_array($kind, ['dispatch', 'delivered'], true) ? shop_tracking($text) : '';
    $cmsg = '';
    $o = $oid ? shop_order($oid) : null; $l = $lid ? shop_line($lid) : null;
    if ($o && $kind === 'dispatch') $cmsg = shop_msg($o, 'dispatched', ['line' => $l, 'tracking' => $tr])[1];
    if ($o && $kind === 'delay') $cmsg = shop_msg($o, 'delayed', ['line' => $l])[1];
    $snip = mb_substr(trim(preg_replace('/\s+/', ' ', strip_tags($body))), 0, 400);
    $st = shop_db()->prepare('INSERT OR IGNORE INTO shop_mail (uid, at, from_addr, supplier, subject, snippet, kind, order_id, line_id, tracking, customer_msg) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
    $st->execute([$uid, $at, mb_substr($from, 0, 160), $sup, mb_substr($subject, 0, 200), $snip, $kind, $oid, $lid, $tr, $cmsg]);
    if (!$st->rowCount()) return null;
    $mid = (int) shop_db()->lastInsertId();
    if ($o) {
        shop_ev($oid, SHOP_SUPPLIERS[$sup]['name'] . ' email (' . $kind . '): ' . mb_substr($subject, 0, 120), $lid);
        if ($l && $tr !== '' && $l['tracking'] === '') shop_db()->prepare('UPDATE shop_lines SET tracking = ?, updated = ? WHERE id = ?')->execute([$tr, now(), $lid]);
        if ($l && $kind === 'dispatch' && in_array($l['status'], ['placed', 'printing'], true)) shop_db()->prepare("UPDATE shop_lines SET status = 'dispatched', updated = ? WHERE id = ?")->execute([now(), $lid]);
    }
    if (in_array($kind, ['delay', 'problem'], true)) shop_push(($kind === 'delay' ? '⏳ Supplier delay' : '⚠️ Supplier problem') . ($o ? ': ' . $o['no'] : ''), SHOP_SUPPLIERS[$sup]['name'] . ' · ' . mb_substr($subject, 0, 100), 'shop-mail-' . $mid);
    return $mid;
}
function shop_inbox_sync(bool $force = false): array {
    $cfg = shop_box_cfg(); if (!$cfg) return ['skipped' => 'no mailbox'];
    if (!$force && (int) shop_kv('box_last') > now() - 600) return ['skipped' => 'recent'];
    shop_kv_set('box_last', (string) now());
    $im = new SmrImap($cfg);
    $im->select('INBOX');
    $last = (int) shop_kv('box_uid', '0');
    $uids = array_values(array_filter($im->uids(), function ($u) use ($last) { return $u > $last; }));
    if ($last === 0) $uids = array_slice($uids, -50);   // first run: just the latest 50
    $uids = array_slice($uids, 0, 60); $n = 0;
    foreach ($uids as $u) {
        $raw = $im->raw($u); [$h] = mail_split($raw); $p = mail_parse($raw);
        $from = mail_addr_list($h['from'] ?? '')[0]['email'] ?? '';
        $body = $p['text'] !== '' ? $p['text'] : html_entity_decode(strip_tags((string) $p['html']));
        if (shop_mail_file($u, $from, mail_hdr_decode($h['subject'] ?? ''), $body, strtotime($h['date'] ?? '') ?: now())) $n++;
        shop_kv_set('box_uid', (string) max((int) shop_kv('box_uid', '0'), $u));
    }
    return ['new' => $n, 'checked' => count($uids)];
}

/* ---------------- tick (from jobs_tick, so at most every 4 min) ---------------- */
function shop_tick(): array {
    $log = []; $pdo = shop_db();
    foreach ($pdo->query("SELECT * FROM shop_orders WHERE status = 'pending' AND stripe_sess != '' AND created > " . (now() - 2 * 86400))->fetchAll() as $o) if (shop_check_paid($o)) $log[] = 'shop paid ' . $o['no'];
    try { $r = shop_inbox_sync(); if (!empty($r['new'])) $log[] = 'shop inbox ' . $r['new']; } catch (Throwable $e) { $log[] = 'shop inbox: ' . $e->getMessage(); }
    // Monday: weekly supplier price re-check on Today (once a week)
    $wk = date('o-W');
    if ((int) date('N') === 1 && (int) date('G') >= 9 && shop_kv('recheck_wk') !== $wk && is_file(__DIR__ . '/planner.php')) {
        shop_kv_set('recheck_wk', $wk);
        try {
            require_once __DIR__ . '/planner.php';
            $due = strtotime(date('Y-m-d 11:00:00'));
            pl_db()->prepare("INSERT INTO pl_items (kind, title, area, wait, what, pri, due, due_t, notes, status, created, updated) VALUES ('task',?,?,?,?,?,?,?,?,'open',?,?)")
                ->execute(['Weekly print shop price re-check', 'graphics', 'me', 'other', 2, $due, $due, 'Spot-check 5–10 shop prices against the supplier sites (instantprint, Solopress, Cheapest Print Online, Banana Print). If anything moved by more than the buffer, ask Claude to collect the prices again.', now(), now()]);
            $log[] = 'shop weekly re-check task';
        } catch (Throwable $e) { $log[] = 'shop recheck: ' . $e->getMessage(); }
    }
    // a paid order with lines still not placed 2 hours before the supplier's cut-off: push once
    $now = now();
    foreach ($pdo->query("SELECT l.*, o.no FROM shop_lines l JOIN shop_orders o ON o.id = l.order_id WHERE o.status = 'paid' AND l.status = 'to_place' AND l.deadline > 0 AND l.deadline > " . ($now - 12 * 3600))->fetchAll() as $l) {
        $sc = shop_line_sup_cut($l); if ($sc - $now < 0 || $sc - $now > 7200) continue;
        if (shop_kv('cutwarn-' . $l['id']) === '') { shop_kv_set('cutwarn-' . $l['id'], '1'); shop_push('⏰ Place ' . $l['no'] . ' now', $l['name'] . ' with ' . (SHOP_SUPPLIERS[$l['supplier']]['name'] ?? $l['supplier']) . ': their cut-off is ' . date('H:i', $sc), 'shop-cut-' . $l['id']); }
    }
    $log = array_merge($log, shop_wait_tick($now));
    shop_up_sweep();
    return $log;
}

/* Paid orders still waiting for the customer's artwork or approval (owner 30 Nov): reminder emails after the set days (1 and 3),
   then after the hold period (7) the line is put on hold and the owner is told once. Nothing is refunded, cancelled or switched off. */
function shop_wait_since(array $l, array $o): int {
    if ($l['status'] === 'art') return (int) $o['paid_at'];
    if ($l['status'] !== 'proof' || !is_file(__DIR__ . '/proofs.php')) return 0;
    require_once __DIR__ . '/proofs.php';   // only once a proof has been sent to them (a draft is still with us)
    $st = proofs_db()->prepare("SELECT MAX(i.updated) FROM proof_items i JOIN proof_sets s ON s.id = i.set_id WHERE s.shop_line = ? AND s.archived = 0 AND i.status = 'waiting'"); $st->execute([(int) $l['id']]);
    return (int) $st->fetchColumn();
}
function shop_wait_tick(int $now = 0): array {
    $now = $now ?: now(); $c = shop_cfg(); $log = []; $rd = shop_remind_days($c); $hd = shop_hold_days($c);
    foreach (shop_db()->query("SELECT l.* FROM shop_lines l JOIN shop_orders o ON o.id = l.order_id WHERE o.status = 'paid' AND l.status IN ('art','proof')")->fetchAll() as $l) {
        $o = shop_order((int) $l['order_id']); $since = shop_wait_since($l, $o); if (!$since) continue;
        $days = (int) floor(($now - $since) / 86400); $tag = $l['status'] . '-' . $since;
        if ($days >= $hd) {
            if (shop_kv('aphold-' . $l['id'] . '-' . $tag) === '') {
                shop_kv_set('aphold-' . $l['id'] . '-' . $tag, (string) $now); shop_kv_set('aphold-' . $l['id'], (string) $now);
                shop_ev((int) $o['id'], $l['name'] . ': on hold, no ' . ($l['status'] === 'art' ? 'artwork' : 'approval') . ' after ' . $hd . ' days. Nothing has been cancelled or refunded: decide what to do.', (int) $l['id']);
                shop_push('⏸ ' . $o['no'] . ' on hold', $l['name'] . ': still no ' . ($l['status'] === 'art' ? 'artwork' : 'approval') . ' after ' . $hd . ' days. Decide what to do.', 'shop-hold-' . $l['id']);
                $log[] = 'shop hold ' . $o['no'];
            }
            continue;
        }
        $due = 0; foreach ($rd as $d) if ($days >= $d) $due = $d;
        if ($due && shop_kv('aprem-' . $l['id'] . '-' . $tag . '-' . $due) === '') {
            foreach ($rd as $d) if ($d <= $due) shop_kv_set('aprem-' . $l['id'] . '-' . $tag . '-' . $d, (string) $now);   // one email, even if two reminders fell due together
            $sent = (int) $c['email_customers'] && shop_email_tpl($o, 'remind', ['line' => $l]);
            shop_ev((int) $o['id'], $l['name'] . ': ' . $due . '-day reminder ' . ($sent ? 'emailed' : 'due (not emailed: send it from the order)'), (int) $l['id']);
            $log[] = 'shop reminder ' . $o['no'];
        }
    }
    return $log;
}

/* ---------------- views ---------------- */
function shop_line_row(array $l): array {
    $sel = json_decode($l['sel'], true) ?: [];
    return ['id' => (int) $l['id'], 'n' => (int) $l['n'], 'pid' => $l['pid'], 'name' => $l['name'], 'sel' => $sel, 'spec' => $l['spec'], 'qty' => (int) $l['qty'],
        'supplier' => $l['supplier'], 'supplier_name' => SHOP_SUPPLIERS[$l['supplier']]['name'] ?? $l['supplier'], 'supplier_site' => SHOP_SUPPLIERS[$l['supplier']]['site'] ?? '',
        'price_id' => $l['price_id'], 'days' => (int) $l['days'], 'cutoff' => (float) $l['cutoff'], 'cost' => (int) $l['cost'], 'sup_del' => shop_sup_delivery((string) $l['supplier'], (int) $l['qty']), 'sell' => (int) $l['sell'], 'arrive' => $l['arrive'], 'new_arrive' => $l['new_arrive'],
        'deadline' => (int) $l['deadline'], 'sup_cut' => shop_line_sup_cut($l), 'next' => in_array($l['status'], ['art', 'proof', 'design'], true) && (int) $l['deadline'] <= now() ? (function ($w) { return ['deadline' => $w['deadline'], 'arrive' => $w['key'], 'sup_cut' => $w['sup_cut']]; })(shop_line_when($l)) : null, 'buffer' => shop_buffer((string) $l['supplier']), 'held' => in_array($l['status'], ['art', 'proof'], true) ? (int) shop_kv('aphold-' . $l['id'], '0') : 0, 'art_mode' => $l['art_mode'], 'files' => json_decode($l['files'], true) ?: [], 'print_file' => json_decode((string) ($l['print_file'] ?? '{}'), true) ?: null, 'proof' => json_decode($l['proof'], true) ?: [], 'brief' => json_decode($l['brief'], true) ?: [],
        'status' => $l['status'], 'status_label' => SHOP_LINE_ST[$l['status']] ?? $l['status'], 'sup_no' => $l['sup_no'], 'sup_at' => (int) $l['sup_at'], 'sup_paid' => (int) $l['sup_paid'],
        'tracking' => $l['tracking'], 'notes' => $l['notes']];
}
function shop_order_row(array $o, bool $full = false): array {
    $lines = array_map('shop_line_row', shop_lines((int) $o['id']));
    if ($full) foreach ($lines as &$ln) $ln += shop_sup_link($ln['price_id'], $ln['qty']); unset($ln);   // owner only: where to place it
    if ($full) foreach ($lines as &$ln) { $pp = shop_product((string) $ln['pid']); if ($pp && $ln['supplier_spec'] !== '' && shop_colour_pick($pp, $ln['sel'])) $ln['supplier_spec'] = shop_colour_sup_spec($ln['supplier_spec'], $pp, $ln['sel']); } unset($ln);   // the colour to order, supplier's spelling
    $r = ['id' => (int) $o['id'], 'no' => $o['no'], 'token' => $o['token'], 'status' => $o['status'], 'status_label' => SHOP_ORDER_ST[$o['status']] ?? $o['status'], 'name' => trim($o['first'] . ' ' . $o['last']),
        'company' => $o['company'], 'email' => $o['email'], 'phone' => $o['phone'], 'total' => (int) $o['total'], 'cost' => (int) $o['cost'] + (int) $o['sup_delivery'], 'paid_at' => (int) $o['paid_at'],
        'margin' => (int) $o['total'] - (int) $o['cost'] - (int) $o['sup_delivery'] - (int) $o['refunded'], 'refunded' => (int) $o['refunded'], 'created' => (int) $o['created'],
        'lines' => $lines, 'to_place' => count(array_filter($lines, function ($l) { return $l['status'] === 'to_place'; })),
        'issues' => (int) shop_db()->query("SELECT COUNT(*) FROM shop_issues WHERE status = 'open' AND order_id = " . (int) $o['id'])->fetchColumn()];
    if ($full) {
        $st = shop_db()->prepare('SELECT * FROM shop_events WHERE order_id = ? ORDER BY at DESC, id DESC LIMIT 200'); $st->execute([(int) $o['id']]);
        $is = shop_db()->prepare('SELECT * FROM shop_issues WHERE order_id = ? ORDER BY at DESC'); $is->execute([(int) $o['id']]);
        $ml = shop_db()->prepare('SELECT * FROM shop_mail WHERE order_id = ? ORDER BY at DESC'); $ml->execute([(int) $o['id']]);
        $r += ['deliver' => json_decode($o['deliver'], true) ?: [], 'bill' => json_decode($o['bill'], true) ?: [], 'po' => $o['po'], 'dnotes' => $o['dnotes'], 'updates_ok' => (int) $o['updates_ok'],
            'items' => (int) $o['items'], 'delivery' => (int) $o['delivery'], 'discount' => (int) $o['discount'], 'disc_code' => $o['disc_code'], 'sup_delivery' => (int) $o['sup_delivery'],
            'stripe_pi' => $o['stripe_pi'], 'invoice' => shop_invoice_url($o), 'url' => shop_order_url($o), 'notes' => $o['notes'], 'events' => $st->fetchAll(), 'issue_list' => array_map(function ($i) { $i['photos'] = json_decode($i['photos'], true) ?: []; return $i; }, $is->fetchAll()),
            'mail' => $ml->fetchAll(), 'msgs' => ['received' => shop_msg($o, 'received'), 'proof' => shop_msg($o, 'proof'), 'remind' => shop_msg($o, 'remind', ['line' => (function ($o) { foreach (shop_lines((int) $o['id']) as $l) if (in_array($l['status'], ['art', 'proof'], true)) return $l; return null; })($o)]), 'dispatched' => shop_msg($o, 'dispatched'), 'delayed' => shop_msg($o, 'delayed')]];
    }
    return $r;
}
/* What the customer sees on their order link (no costs, no suppliers). */
function shop_order_public(array $o): array {
    return ['no' => $o['no'], 'status' => $o['status'], 'first' => $o['first'], 'email' => $o['email'], 'total' => (int) $o['total'], 'delivery' => (int) $o['delivery'], 'discount' => (int) $o['discount'],
        'paid_at' => (int) $o['paid_at'], 'invoice' => !in_array($o['status'], ['pending', 'check'], true) ? shop_invoice_url($o) : '', 'emailed' => shop_kv('mailed-' . $o['id']) === '1',
        'lines' => array_map(function ($l) use ($o) { $p = json_decode($l['proof'], true) ?: [];
            $why = shop_issue_open_why($o, $l);
            return ['id' => (int) $l['id'], 'n' => (int) $l['n'], 'pid' => $l['pid'] ?? '', 'sel' => json_decode($l['sel'] ?? '{}', true) ?: new stdClass(), 'can_report' => $why === '', 'report_why' => $why, 'name' => $l['name'], 'qty' => (int) $l['qty'], 'spec' => $l['spec'], 'sell' => (int) $l['sell'], 'arrive' => $l['new_arrive'] ?: $l['arrive'], 'delayed' => $l['new_arrive'] !== '',
                'from_approval' => in_array($l['status'], ['art', 'proof', 'design'], true) ? (int) $l['days'] + (int) shop_cfg()['extra_day'] : 0,
                'approve' => $o['status'] !== 'pending' ? (shop_approval_note($l)['text'] ?? '') : '', 'proof_url' => $o['status'] !== 'pending' ? shop_line_proof_url($l) : '', 'status' => $l['status'], 'status_label' => SHOP_LINE_ST[$l['status']] ?? '', 'tracking' => $l['tracking'], 'art_mode' => $l['art_mode'],
                'proof' => $p ? ['status' => $p['status'] ?? '', 'by' => $p['by'] ?? '', 'at' => $p['at'] ?? '', 'ref' => substr((string) (($p['files_sha256'][0] ?? '') ?: ($p['hash'] ?? '')), 0, 12)] : null]; }, shop_lines((int) $o['id']))];
}
function shop_summary(): array {
    $pdo = shop_db();
    return ['to_place' => (int) $pdo->query("SELECT COUNT(*) FROM shop_lines l JOIN shop_orders o ON o.id = l.order_id WHERE o.status = 'paid' AND l.status = 'to_place'")->fetchColumn(),
        'issues' => (int) $pdo->query("SELECT COUNT(*) FROM shop_issues WHERE status = 'open'")->fetchColumn(),
        'mail' => (int) $pdo->query("SELECT COUNT(*) FROM shop_mail WHERE handled = 0 AND kind IN ('delay','problem')")->fetchColumn(),
        'waiting' => (int) $pdo->query("SELECT COUNT(*) FROM shop_lines l JOIN shop_orders o ON o.id = l.order_id WHERE o.status = 'paid' AND l.status IN ('art','proof','design')")->fetchColumn()];
}
require_once __DIR__ . '/shop_more.php';
require_once __DIR__ . '/shop_account.php';

<?php
/* SMR print shop API. Customer actions are open (rate-limited); owner actions (adm_*) need the SMR Admin cookie + CSRF header.
   Prices are always worked out again here from shop/data: nothing the page sends is trusted as a price. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/shop.php';
header('X-Content-Type-Options: nosniff'); header('X-Robots-Tag: noindex, nofollow'); header('Cache-Control: no-store');

$a = $_GET['a'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$ipk = 'shop:' . hash('sha256', client_ip());
$fail = function (string $m, int $code = 400) { json_out(['ok' => false, 'error' => $m], $code); };

/* ---------- GET: back from Stripe, order page data, artwork files for the owner ---------- */
if ($method === 'GET') {
    if ($a === 'back') {   // Stripe success_url
        $o = shop_order_by_token((string) ($_GET['k'] ?? ''));
        if (!$o) { header('Location: /shop/'); exit; }
        if ($o['status'] === 'pending' && preg_match('/^cs_[A-Za-z0-9_]+$/', (string) ($_GET['sid'] ?? '')) && hash_equals($o['stripe_sess'], (string) $_GET['sid'])) shop_check_paid($o);
        header('Location: /shop/#/order/' . $o['token'] . '/paid'); exit;
    }
    if ($a === 'order') {
        $o = shop_order_by_token((string) ($_GET['k'] ?? ''));
        if (!$o) $fail('Order not found.', 404);
        if (too_many($ipk . ':og', 120, 600)) $fail('Please slow down a little.', 429); note_fail($ipk . ':og');
        // ask Stripe at most every 20 seconds per order, however often the page is opened
        if ($o['status'] === 'pending' && now() - (int) shop_kv('chk-' . $o['id'], '0') >= 20) { shop_kv_set('chk-' . $o['id'], (string) now()); shop_check_paid($o) && ($o = shop_order((int) $o['id'])); }
        if (!admin_token()) shop_db()->prepare('UPDATE shop_orders SET views = views + 1 WHERE id = ?')->execute([(int) $o['id']]);
        json_out(['ok' => true, 'order' => shop_order_public($o)]);
    }
    if ($a === 'cfg') json_out(['ok' => true, 'cfg' => shop_cfg_public()]);
    if ($a === 'pdata') {   // price data for the shop page: customer prices only, no costs or supplier names
        $f = (string) ($_GET['f'] ?? '');
        $j = preg_match('/^[a-z0-9][a-z0-9._-]*\.json$/', $f) ? shop_pub_json($f) : null;
        if ($j === null) { http_response_code(404); header('Content-Type: application/json'); exit('{"ok":false}'); }
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: ' . (isset($_GET['v']) ? 'public, max-age=86400' : 'no-cache'));
        exit($j);
    }
    if ($a === 'quote_get') {
        if (too_many($ipk . ':qg', 60, 600)) $fail('Please slow down a little.', 429);
        $q = shop_quote_get((string) ($_GET['k'] ?? ''));
        if (!$q) { note_fail($ipk . ':qg'); $fail('We couldn\'t find that quote.', 404); }
        json_out(['ok' => true, 'quote' => shop_quote_public_row($q)]);
    }
    if ($a === 'adm_pack') {   // owner only: evidence pack ZIP for one problem report
        if (!admin_token()) { http_response_code(403); exit('Log in to SMR Admin first.'); }
        try { $zf = shop_issue_pack((int) ($_GET['id'] ?? 0)); } catch (Throwable $e) { http_response_code(404); exit('Not found'); }
        header('Content-Type: application/zip'); header('Content-Length: ' . filesize($zf));
        header('Content-Disposition: attachment; filename="problem-' . (int) $_GET['id'] . '-evidence.zip"');
        readfile($zf); @unlink($zf); exit;
    }
    if ($a === 'file') {   // owner only: artwork and issue photos
        if (!admin_token()) { http_response_code(403); exit('Log in to SMR Admin first.'); }
        $o = shop_order((int) ($_GET['o'] ?? 0)); $f = basename((string) ($_GET['f'] ?? ''));
        $p = $o ? private_dir() . '/shop/' . (int) $o['id'] . '/' . $f : '';
        if (!$o || $f === '' || $f[0] === '.' || !is_file($p)) { http_response_code(404); exit('Not found'); }
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($p) ?: 'application/octet-stream';
        header('Content-Type: ' . $mime); header('Content-Length: ' . filesize($p));
        header('Content-Disposition: ' . (empty($_GET['dl']) && preg_match('#^image/(jpeg|png|webp)$#', $mime) ? 'inline' : 'attachment') . '; filename="' . preg_replace('/[^A-Za-z0-9._-]/', '_', $f) . '"');
        header("Content-Security-Policy: default-src 'none'; sandbox");
        readfile($p); exit;
    }
    $fail('Unknown action', 404);
}

if ($method !== 'POST') $fail('POST only', 405);
if (!same_origin()) $fail('Bad origin', 403);

/* ---------- photo for a problem report (raw body) ---------- */
if ($a === 'issue_photo') {
    if (too_many($ipk . ':iph', 40, 3600)) $fail('Too many photos at once. Please wait a few minutes.', 429);
    note_fail($ipk . ':iph');
    $o = shop_order_by_token((string) ($_GET['k'] ?? '')); if (!$o) $fail('Order not found.', 404);
    $data = (string) file_get_contents('php://input', false, null, 0, 15 * 1048576 + 1);
    try { json_out(['ok' => true] + shop_issue_photo($data, (string) ($_GET['n'] ?? ''), (string) ($_GET['t'] ?? ''))); } catch (Throwable $e) { $fail($e->getMessage()); }
}

/* ---------- upload pieces (raw body, so big files never sit in PHP memory twice) ---------- */
if ($a === 'up_chunk') {
    if (too_many($ipk . ':chunk', 400, 600)) $fail('Too many uploads at once. Please wait a minute.', 429);
    note_fail($ipk . ':chunk');
    $data = (string) file_get_contents('php://input', false, null, 0, SHOP_CHUNK + 1);
    try { $got = shop_up_chunk((string) ($_GET['id'] ?? ''), (int) ($_GET['off'] ?? -1), $data); json_out(['ok' => true, 'got' => $got]); }
    catch (Throwable $e) { $fail($e->getMessage(), $e->getCode() === 409 ? 409 : 400); }
}

$in = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($in)) $in = $_POST;

/* ---------- customer actions ---------- */
switch ($a) {
    /* ---------- customer accounts: emailed sign-in links, no passwords (demo-lib/shop_account.php) ---------- */
    case 'acct_link':   // {email, create}: always the same answer, so it can't be used to test which emails we know
        if (too_many($ipk . ':al', 6, 3600)) $fail('You’ve asked for a few links already. Please wait a little' . shop_or_wa() . '.', 429);
        note_fail($ipk . ':al');
        try { shop_signin_request((string) ($in['email'] ?? ''), !empty($in['create'])); } catch (Throwable $e) { $fail($e->getMessage()); }
        json_out(['ok' => true]);
    case 'acct_open':   // {k}: the link from the email; signs this device in
        if (too_many($ipk . ':ao', 20, 3600)) $fail('Please wait a little and try again.', 429);
        $r = shop_signin_redeem((string) ($in['k'] ?? ''));
        if (!$r) { note_fail($ipk . ':ao'); $fail('That link has expired or has already been used.', 410); }
        set_cookie(SHOP_ACCT_COOKIE, $r['sess'], now() + SHOP_SESS_TTL, '/shop/', 'Lax');
        json_out(['ok' => true, 'email' => $r['acct']['email']]);
    case 'acct': case 'acct_save': case 'acct_basket': case 'acct_out':
        $sess = (string) ($_COOKIE[SHOP_ACCT_COOKIE] ?? '');
        $acct = $sess !== '' ? shop_sess_acct($sess) : null;
        if ($a === 'acct_out') { if ($sess !== '') shop_signout($sess); set_cookie(SHOP_ACCT_COOKIE, '', 1, '/shop/', 'Lax'); json_out(['ok' => true]); }
        if (!$acct) json_out(['ok' => true, 'signedIn' => false]);
        try {
            if ($a === 'acct_save') { if (too_many($ipk . ':as', 60, 3600)) $fail('Please slow down a little.', 429); note_fail($ipk . ':as'); $acct = shop_acct_save($acct, (array) ($in['profile'] ?? [])); }
            if ($a === 'acct_basket') { if (too_many($ipk . ':ab', 240, 3600)) $fail('Please slow down a little.', 429); note_fail($ipk . ':ab'); json_out(['ok' => true, 'basket_at' => shop_acct_basket($acct, $in['lines'] ?? []) * 1000]); }
        } catch (Throwable $e) { $fail($e->getMessage()); }
        json_out(['ok' => true, 'signedIn' => true] + shop_acct_view($acct));
    case 'quote':   // prices a basket (used on the review step and the basket so the page always shows the server's figures)
        if (too_many($ipk . ':q', 120, 600)) $fail('Please slow down a little.', 429);
        note_fail($ipk . ':q');
        try { $Q = shop_quote((array) ($in['lines'] ?? []), (string) ($in['discount'] ?? ''), 0, (string) ($in['quote_ref'] ?? '')); }
        catch (Throwable $e) { $fail($e->getMessage()); }
        $pc = (string) ($in['postcode'] ?? '');
        json_out(['ok' => true, 'quote' => shop_quote_public($Q), 'postcode' => $pc === '' ? null : ['valid' => shop_pc_valid($pc), 'mainland' => shop_pc_mainland($pc), 'pc' => shop_pc($pc)]]);
    case 'discount':
        if (too_many($ipk . ':d', 20, 600)) $fail('Too many tries. Please wait a few minutes.', 429);
        note_fail($ipk . ':d');
        try { $Q = shop_quote((array) ($in['lines'] ?? []), (string) ($in['code'] ?? '')); } catch (Throwable $e) { $fail($e->getMessage()); }
        if (!$Q['disc']) json_out(['ok' => false, 'error' => 'That code isn\'t valid.']);
        if (($Q['disc']['why'] ?? '') === 'min') json_out(['ok' => false, 'error' => 'That code needs ' . shop_money((int) round($Q['disc']['min'] * 100)) . ' or more on the items it covers.']);
        if (($Q['disc']['why'] ?? '') === 'items') json_out(['ok' => false, 'error' => $Q['disc']['note']]);
        json_out(['ok' => true, 'code' => $Q['disc']['code'], 'type' => $Q['disc']['type'], 'value' => $Q['disc']['value'], 'off' => $Q['discount'], 'note' => $Q['disc']['note'] ?? '', 'quote' => shop_quote_public($Q)]);
    case 'quote_save':   // "Save this quote": prices held for 7 days, emailed, and the owner gets a lead
        if (too_many($ipk . ':qs', 8, 3600)) $fail('You\'ve saved a few quotes already. Please wait a little or message us.', 429);
        note_fail($ipk . ':qs');
        try { $r = shop_quote_save($in); } catch (Throwable $e) { $fail($e->getMessage()); }
        json_out(['ok' => true, 'url' => $r['url'], 'token' => $r['token'], 'emailed' => $r['emailed']]);
    case 'issue':   // customer reports a problem with one item
        if (too_many($ipk . ':iss', 6, 3600)) $fail('Please wait a little before sending another report.', 429);
        $o = shop_order_by_token((string) ($in['k'] ?? '')); if (!$o) $fail('Order not found.', 404);
        note_fail($ipk . ':iss');
        try { $iid = shop_issue_report($o, $in); } catch (Throwable $e) { $fail($e->getMessage()); }
        json_out(['ok' => true, 'id' => $iid]);
    case 'postcode':
        if (too_many($ipk . ':pc', 120, 600)) $fail('Please slow down a little.', 429); note_fail($ipk . ':pc');
        $pc = (string) ($in['postcode'] ?? '');
        json_out(['ok' => true, 'valid' => shop_pc_valid($pc), 'mainland' => shop_pc_mainland($pc), 'pc' => shop_pc($pc)]);
    case 'up_start':
        if (too_many($ipk . ':up', 40, 3600)) $fail('Too many uploads. Please try again in a while.', 429);
        note_fail($ipk . ':up');
        try { json_out(['ok' => true, 'id' => shop_up_start((string) ($in['name'] ?? ''), (int) ($in['size'] ?? 0), (string) ($in['type'] ?? '')), 'chunk' => SHOP_CHUNK]); }
        catch (Throwable $e) { $fail($e->getMessage()); }
    case 'up_finish':
        if (too_many($ipk . ':uf', 60, 3600)) $fail('Too many uploads. Please try again in a while.', 429); note_fail($ipk . ':uf');
        try { json_out(['ok' => true] + shop_up_finish((string) ($in['id'] ?? ''), (string) ($in['sha'] ?? ''))); } catch (Throwable $e) { $fail($e->getMessage()); }
    case 'proofread':   // free spelling & grammar check: never fails loudly, the proof just says it couldn't run
        if (too_many($ipk . ':pr', 60, 3600)) json_out(['ok' => false, 'why' => 'busy']);
        note_fail($ipk . ':pr');
        if (function_exists('session_write_close')) session_write_close();
        json_out(shop_proofread($in));
    case 'brief':   // design service request on its own (before ordering)
        if (too_many($ipk . ':b', 6, 3600)) $fail('Thanks, we already have your requests. We\'ll be in touch soon.', 429);
        note_fail($ipk . ':b');
        $b = is_array($in['brief'] ?? null) ? $in['brief'] : [];
        $name = mb_substr(trim((string) ($in['name'] ?? ($b['name'] ?? ''))), 0, 80); $phone = mb_substr(trim((string) ($in['phone'] ?? '')), 0, 30); $email = strtolower(mb_substr(trim((string) ($in['email'] ?? '')), 0, 160));
        if ($phone === '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $fail('Please give us a phone number or email so our designer can contact you.');
        $id = shop_lead(['name' => $name, 'business' => (string) ($b['business'] ?? ''), 'phone' => $phone, 'email' => $email,
            'what' => 'Design: ' . mb_substr((string) ($in['product'] ?? 'print'), 0, 80) . ' ' . mb_substr((string) ($in['size'] ?? ''), 0, 30),
            'notes' => shop_brief_text(array_map(function ($v) { return is_string($v) ? mb_substr($v, 0, 2000) : $v; }, array_slice($b, 0, 30)))]);
        json_out(['ok' => true, 'id' => $id]);
    case 'order':   // checkout: save the order, then send them to Stripe
        if (too_many($ipk . ':o', 20, 3600)) $fail('Too many attempts. Please try again later' . shop_or_wa() . '.', 429);
        note_fail($ipk . ':o');
        $why = shop_payable();
        if ($why) $fail((in_array('markup', $why, true) ? 'Online checkout isn\'t open yet.' : 'Card payments are switched off at the moment.') . (shop_contact()['whatsapp'] !== '' ? ' Please message us on WhatsApp to order.' : ' Please email your order to ' . shop_contact()['email'] . '.'), 423);
        try {
            $r = shop_create($in);
            if (!empty($r['changed'])) json_out(['ok' => false, 'changed' => true, 'quote' => $r['quote'], 'error' => 'Prices have just changed. Please check the new total before paying.']);
            $url = shop_checkout($r['order']);
            json_out(['ok' => true, 'no' => $r['order']['no'], 'token' => $r['order']['token'], 'pay_url' => $url]);
        } catch (Throwable $e) { $fail($e->getMessage()); }
    case 'attach':   // artwork uploaded after ordering, from the order page
        if (too_many($ipk . ':at', 30, 3600)) $fail('Too many uploads. Please try again in a while.', 429); note_fail($ipk . ':at');
        $o = shop_order_by_token((string) ($in['k'] ?? '')); if (!$o) $fail('Order not found.', 404);
        if ($o['status'] === 'pending') $fail('Please finish paying for your order first. You can upload your artwork straight after.');
        $l = shop_line((int) ($in['line'] ?? 0));
        if (!$l || (int) $l['order_id'] !== (int) $o['id'] || !in_array($l['status'], ['art', 'proof'], true)) $fail('This item doesn\'t need artwork now.');
        $files = json_decode($l['files'], true) ?: [];
        foreach (array_slice((array) ($in['uploads'] ?? []), 0, 10) as $uid) if ($u = shop_upload_claim((string) $uid, (int) $o['id'], private_dir() . '/shop/' . (int) $o['id'])) $files[] = $u;
        shop_db()->prepare("UPDATE shop_lines SET files = ?, art_mode = 'upload', status = 'proof', updated = ? WHERE id = ?")->execute([json_encode($files), now(), (int) $l['id']]);
        shop_kv_set('aphold-' . $l['id'], '');   // no longer on hold: their file is in
        shop_ev((int) $o['id'], 'Customer uploaded artwork: ' . implode(', ', array_column($files, 'name')), (int) $l['id'], 'customer');
        shop_push('📎 Artwork in: ' . $o['no'], $l['name'] . ': make their proof', 'shop-art-' . $l['id']);
        json_out(['ok' => true]);
}

/* ---------- owner actions ---------- */
if (strpos($a, 'adm_') !== 0) $fail('Unknown action', 404);
$tok = admin_token();
if (!$tok) $fail('Please log in to SMR Admin again.', 401);
if (!hash_equals($tok['csrf'], (string) ($_SERVER['HTTP_X_CSRF'] ?? ''))) $fail('Please reload the page.', 403);
$pdo = shop_db();
$str = function ($k, $max = 300) use (&$in) { return mb_substr(trim((string) ($in[$k] ?? '')), 0, $max); };
$order = function () use ($in, $fail) { $o = shop_order((int) ($in['id'] ?? 0)); if (!$o) $fail('Order not found.', 404); return $o; };
$line = function () use ($in, $fail) { $l = shop_line((int) ($in['line'] ?? 0)); if (!$l) $fail('Item not found.', 404); return $l; };
$detail = function (int $oid, array $extra = []) { json_out($extra + ['ok' => true, 'order' => shop_order_row(shop_order($oid), true), 'sum' => shop_summary()]); };

switch ($a) {
    case 'adm_list':
        if (!empty($in['check'])) { foreach ($pdo->query("SELECT * FROM shop_orders WHERE status = 'pending' AND stripe_sess != '' AND created > " . (now() - 2 * 86400))->fetchAll() as $o) shop_check_paid($o); }
        $f = (string) ($in['f'] ?? 'open');
        $where = ['open' => "status = 'paid'", 'pending' => "status IN ('pending','check')", 'done' => "status IN ('done','refunded','cancelled')", 'all' => '1=1'][$f] ?? "status = 'paid'";
        $rows = array_map('shop_order_row', $pdo->query("SELECT * FROM shop_orders WHERE $where ORDER BY created DESC LIMIT 200")->fetchAll());
        json_out(['ok' => true, 'orders' => $rows, 'sum' => shop_summary(), 'cfg' => shop_cfg_admin(), 'line_st' => SHOP_LINE_ST]);
    case 'adm_get': $o = $order(); if ($o['status'] === 'pending') shop_check_paid($o); $detail((int) $o['id']);
    case 'adm_line':   // supplier order no., placed date, what was paid, tracking, status, notes
        $l = $line(); $o = shop_order((int) $l['order_id']);
        $f = []; $log = [];
        if (isset($in['sup_no'])) { $f['sup_no'] = $str('sup_no', 60); if ($f['sup_no'] !== $l['sup_no']) $log[] = 'supplier order no. ' . ($f['sup_no'] ?: '(cleared)'); }
        if (isset($in['sup_paid'])) { $f['sup_paid'] = (int) round((float) $in['sup_paid'] * 100); $log[] = 'paid supplier ' . shop_money($f['sup_paid']); }
        if (isset($in['tracking'])) { $f['tracking'] = $str('tracking', 300); if ($f['tracking'] !== $l['tracking']) $log[] = 'tracking ' . ($f['tracking'] ?: '(cleared)'); }
        if (isset($in['notes'])) $f['notes'] = $str('notes', 2000);
        if (isset($in['status']) && isset(SHOP_LINE_ST[$in['status']]) && $in['status'] !== $l['status']) {
            if (in_array($in['status'], SHOP_PRINT_ST, true) && !in_array($l['status'], SHOP_PRINT_ST, true) && !shop_line_signed($l))
                $fail('This item has no signed-off proof yet. Send them a proof from SMR Admin → Proofs (Make a proof) first: nothing goes to print until they approve it.');
            $f['status'] = $in['status']; $log[] = SHOP_LINE_ST[$in['status']];
            if ($in['status'] === 'placed' && !(int) $l['sup_at']) $f['sup_at'] = now();
        }
        if (isset($in['supplier']) && isset(SHOP_SUPPLIERS[$in['supplier']]) && $in['supplier'] !== $l['supplier']) { $f['supplier'] = $in['supplier']; $log[] = 'supplier changed to ' . SHOP_SUPPLIERS[$in['supplier']]['name']; }
        if ($f) { $f['updated'] = now(); $pdo->prepare('UPDATE shop_lines SET ' . implode(', ', array_map(function ($k) { return $k . ' = ?'; }, array_keys($f))) . ' WHERE id = ?')->execute(array_merge(array_values($f), [(int) $l['id']])); }
        if ($log) shop_ev((int) $o['id'], $l['name'] . ': ' . implode(', ', $log), (int) $l['id'], 'owner');
        // all lines delivered → order completed
        $open = (int) $pdo->query("SELECT COUNT(*) FROM shop_lines WHERE order_id = " . (int) $o['id'] . " AND status NOT IN ('delivered','cancelled')")->fetchColumn();
        if (!$open && $o['status'] === 'paid') { $pdo->prepare("UPDATE shop_orders SET status = 'done', updated = ? WHERE id = ?")->execute([now(), (int) $o['id']]); shop_ev((int) $o['id'], 'Order completed', 0, 'owner'); }
        $detail((int) $o['id']);
    case 'adm_line_proof':   // make (or open) the SMR Admin → Proofs set for this line, so the customer signs off there
        require_once dirname(__DIR__) . '/demo-lib/proofs.php';
        $l = $line(); $o = shop_order((int) $l['order_id']); $pp = proofs_db();
        $st = $pp->prepare('SELECT * FROM proof_sets WHERE shop_line = ? AND archived = 0 ORDER BY id DESC LIMIT 1'); $st->execute([(int) $l['id']]); $s = $st->fetch();
        if (!$s) {
            do { $tok = rand_token(12); } while (proof_by_token($tok));
            $name = trim($o['first'] . ' ' . $o['last']); $now = now();
            $pp->prepare("INSERT INTO proof_sets (token, client, person, phone, email, area, title, note, shop_line, created, updated) VALUES (?,?,?,?,?,'graphics',?,?,?,?,?)")
                ->execute([$tok, $o['company'] !== '' ? $o['company'] : $name, $name, $o['phone'], strtolower($o['email']), $o['no'] . ' · ' . $l['name'], 'Print shop order ' . $o['no'], (int) $l['id'], $now, $now]);
            $sid = (int) $pp->lastInsertId();
            $pp->prepare("INSERT INTO proof_items (set_id, n, name, kind, status, created, updated) VALUES (?, 1, ?, '', 'draft', ?, ?)")->execute([$sid, $l['name'], $now, $now]);
            proof_ev($sid, 'note', 'Proof created for print shop order ' . $o['no']);
            shop_ev((int) $o['id'], $l['name'] . ': proof started in SMR Admin → Proofs', (int) $l['id'], 'owner');
            $s = proof_set($sid);
        }
        json_out(['ok' => true, 'set' => (int) $s['id'], 'token' => $s['token'], 'open' => '/demo-admin/#proofs']);
    case 'adm_delay':   // new arrival date + ready message (optionally emailed now)
        $l = $line(); $o = shop_order((int) $l['order_id']);
        $d = $str('date', 10); if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) $fail('Pick the new date.');
        $pdo->prepare('UPDATE shop_lines SET new_arrive = ?, updated = ? WHERE id = ?')->execute([$d, now(), (int) $l['id']]);
        shop_ev((int) $o['id'], $l['name'] . ': delayed, now arriving ' . shop_fdate($d) . ($str('why') !== '' ? ' (' . $str('why') . ')' : ''), (int) $l['id'], 'owner');
        [$sub, $txt] = shop_msg($o, 'delayed', ['line' => shop_line((int) $l['id']), 'date' => $d, 'why' => $str('why', 500)]);
        $sent = !empty($in['email']) ? shop_email($o, $sub, $txt) : false;
        $detail((int) $o['id'], ['msg' => $txt, 'wa' => shop_wa($o, $txt), 'emailed' => $sent]);
    case 'adm_notify':   // send one of the ready messages by email (WhatsApp links are made in the page)
        $o = $order(); $kind = $str('kind', 20);
        if (!in_array($kind, ['received', 'proof', 'remind', 'dispatched', 'delayed', 'custom'], true)) $fail('Unknown message.');
        $l = !empty($in['line']) ? shop_line((int) $in['line']) : null;
        if ($kind === 'custom') { $sub = $str('subject', 160) ?: 'Your SMR print order ' . $o['no']; $txt = mb_substr((string) ($in['text'] ?? ''), 0, 6000); }
        else { if ($kind === 'remind' && !$l) foreach (shop_lines((int) $o['id']) as $x) if (in_array($x['status'], ['art', 'proof'], true)) { $l = $x; break; }
            [$sub, $txt] = shop_msg($o, $kind, ['line' => $l, 'tracking' => $l['tracking'] ?? '', 'date' => $l['new_arrive'] ?? '']); }
        if (trim($txt) === '') $fail('The message is empty.');
        if (!shop_email($o, $sub, $txt)) $fail('The email didn\'t send. Check SMR Admin → Email is set up.');
        $detail((int) $o['id'], ['emailed' => true]);
    case 'adm_issue':   // log / update a problem (damaged, wrong, late, reprint); photos come as data URLs from the page
        $o = $order(); $iid = (int) ($in['issue'] ?? 0);
        if ($iid) {
            $st = $pdo->prepare('SELECT * FROM shop_issues WHERE id = ? AND order_id = ?'); $st->execute([$iid, (int) $o['id']]); $is = $st->fetch(); if (!$is) $fail('Not found.', 404);
            $status = in_array($in['status'] ?? '', ['open', 'closed'], true) ? $in['status'] : $is['status'];
            $pdo->prepare('UPDATE shop_issues SET status = ?, outcome = ?, closed_at = ? WHERE id = ?')->execute([$status, $str('outcome', 1000) ?: $is['outcome'], $status === 'closed' ? now() : 0, $iid]);
            shop_ev((int) $o['id'], 'Problem ' . ($status === 'closed' ? 'closed' : 'updated') . ($str('outcome') !== '' ? ': ' . $str('outcome') : ''), (int) $is['line_id'], 'owner');
            $detail((int) $o['id']);
        }
        $kind = in_array($in['kind'] ?? '', ['damaged', 'wrong', 'late', 'quality', 'missing', 'reprint', 'other'], true) ? $in['kind'] : 'other';
        $photos = []; $dir = private_dir() . '/shop/' . (int) $o['id']; if (!is_dir($dir)) @mkdir($dir, 0750, true);
        foreach (array_slice((array) ($in['photos'] ?? []), 0, 8) as $k => $p) {
            $x = shop_dataurl_jpeg((string) $p, 8000000); if (!$x) continue;
            [$t, $d] = explode(':', $x, 2); $fn = 'issue-' . now() . '-' . $k . '.' . ($t === 'png' ? 'png' : 'jpg');
            file_put_contents($dir . '/' . $fn, base64_decode($d)); $photos[] = $fn;
        }
        $pdo->prepare('INSERT INTO shop_issues (order_id, line_id, at, kind, note, photos) VALUES (?,?,?,?,?,?)')->execute([(int) $o['id'], (int) ($in['line'] ?? 0), now(), $kind, $str('note', 2000), json_encode($photos)]);
        shop_ev((int) $o['id'], 'Problem logged (' . $kind . '): ' . $str('note', 200), (int) ($in['line'] ?? 0), 'owner');
        $l = !empty($in['line']) ? shop_line((int) $in['line']) : null;
        $supMsg = 'Hi, we have a problem with order ' . ($l['sup_no'] ?? '') . ' (our ref ' . $o['no'] . ')' . ($l ? ' for ' . $l['name'] . ' × ' . number_format((int) $l['qty']) : '') . ".\n\n"
            . ['damaged' => 'It arrived damaged.', 'wrong' => 'What arrived doesn\'t match what was ordered.', 'late' => 'It hasn\'t arrived by the promised date.', 'quality' => 'The print quality isn\'t right.', 'missing' => 'Part of the order is missing.', 'reprint' => 'We need it reprinted.', 'other' => ''][$kind]
            . ($str('note') !== '' ? ' ' . $str('note', 2000) : '') . ($photos ? "\n\nPhotos attached." : '') . "\n\nPlease can you reprint / replace it as soon as possible and let us know the new dispatch date.\n\nThanks,\nSummar\nSMR Graphics & Print\n" . shop_contact_line();
        $detail((int) $o['id'], ['supplier_msg' => $supMsg]);
    case 'adm_refund':
        $o = $order(); $amt = (int) round((float) ($in['amount'] ?? 0) * 100);
        try { shop_refund($o, $amt, $str('why', 200)); } catch (Throwable $e) { $fail($e->getMessage()); }
        $detail((int) $o['id']);
    case 'adm_order':   // order-level status / private notes
        $o = $order();
        if (isset($in['notes'])) $pdo->prepare('UPDATE shop_orders SET notes = ?, updated = ? WHERE id = ?')->execute([$str('notes', 4000), now(), (int) $o['id']]);
        if (($in['status'] ?? '') === 'paid' && $o['status'] === 'check') { shop_ev((int) $o['id'], 'Payment checked in Stripe by the owner', 0, 'owner'); shop_mark_paid((int) $o['id'], '', true); }   // a mismatch the owner has checked: now paid, with invoice and emails
        elseif (isset($in['status']) && in_array($in['status'], ['paid', 'done', 'cancelled'], true) && $in['status'] !== $o['status'] && $o['status'] !== 'pending' && !($o['status'] === 'check' && $in['status'] !== 'cancelled')) {
            $pdo->prepare('UPDATE shop_orders SET status = ?, updated = ? WHERE id = ?')->execute([$in['status'], now(), (int) $o['id']]);
            shop_ev((int) $o['id'], 'Order marked ' . SHOP_ORDER_ST[$in['status']], 0, 'owner');
        }
        $detail((int) $o['id']);
    case 'adm_paid_check': $o = $order(); shop_check_paid($o); $detail((int) $o['id']);
    case 'adm_mail':   // supplier inbox list (+ check now)
        $r = null;
        if (!empty($in['sync'])) { try { $r = shop_inbox_sync(true); } catch (Throwable $e) { $fail('Mailbox: ' . $e->getMessage()); } }
        $rows = $pdo->query("SELECT m.*, o.no AS order_no, o.token, o.first, o.phone, l.name AS line_name FROM shop_mail m LEFT JOIN shop_orders o ON o.id = m.order_id LEFT JOIN shop_lines l ON l.id = m.line_id ORDER BY m.at DESC LIMIT 150")->fetchAll();
        foreach ($rows as &$m) $m['wa'] = $m['customer_msg'] !== '' && $m['phone'] ? shop_wa(['phone' => $m['phone']], $m['customer_msg']) : '';
        json_out(['ok' => true, 'mail' => $rows, 'sync' => $r, 'sum' => shop_summary(), 'box' => shop_cfg_admin()['box']]);
    case 'adm_mail_done':
        $pdo->prepare('UPDATE shop_mail SET handled = 1 WHERE id = ?')->execute([(int) ($in['mid'] ?? 0)]);
        if (!empty($in['order'])) { $pdo->prepare('UPDATE shop_mail SET order_id = ?, line_id = ? WHERE id = ?')->execute([(int) $in['order'], (int) ($in['line'] ?? 0), (int) ($in['mid'] ?? 0)]); }
        json_out(['ok' => true, 'sum' => shop_summary()]);
    case 'adm_owner_price':   // owner-set prices (owner, 1 Dec): add/replace one, or delete one; under the floor only with his confirmation
        $c = shop_cfg(); $L = shop_owner_prices();
        if (isset($in['delete'])) { array_splice($L, (int) $in['delete'], 1); $c['owner_prices'] = array_values($L); shop_cfg_save($c); json_out(['ok' => true, 'cfg' => shop_cfg_admin()]); }
        $pid = preg_replace('/[^a-z0-9-]/', '', (string) ($in['pid'] ?? '')); $qty = (int) ($in['qty'] ?? 0); $price = (int) round((float) ($in['price'] ?? 0));
        $sel = []; foreach ((array) ($in['sel'] ?? []) as $o => $v) if (is_string($v) && $v !== '') $sel[mb_substr((string) $o, 0, 80)] = mb_substr($v, 0, 120);
        $chk = shop_owner_check($pid, $sel, $qty, $price);
        if (!$chk) $fail('That product, spec or quantity isn\'t on sale. Check the options and the quantity.');
        if ($chk['below'] && empty($in['confirm'])) json_out(['ok' => false, 'need_confirm' => true, 'check' => $chk]);
        $L = array_values(array_filter($L, function ($e) use ($pid, $sel, $qty) { return !(($e['pid'] ?? '') === $pid && (array) ($e['sel'] ?? []) == $sel && (int) ($e['qty'] ?? 0) === $qty); }));
        $L[] = ['pid' => $pid, 'sel' => $sel, 'qty' => $qty, 'price' => $price, 'ok_below' => $chk['below'] ? 1 : 0, 'confirmed_at' => $chk['below'] ? now() : 0, 'at' => now()];
        $c['owner_prices'] = $L; shop_cfg_save($c);
        json_out(['ok' => true, 'check' => $chk, 'cfg' => shop_cfg_admin()]);
    case 'adm_cfg':
        $c = shop_cfg();
        if (array_key_exists('markup', $in)) {
            $m = $in['markup'];
            if ($m === null || $m === '' || $m === false || $m === 'default') $c['markup'] = SHOP_PRICING;
            elseif (($m['type'] ?? '') === 'model') { $mm = shop_model_clean($m); if (!$mm) $fail('Please check the pricing figures: every figure needs to be 0 or more, bands need to go up, and the card fee under 20%.'); $c['markup'] = $mm; }
            else { $m = ['type' => ($m['type'] ?? '') === 'times' ? 'times' : 'percent', 'value' => round((float) ($m['value'] ?? 0), 3)]; if (!shop_markup_ok($m)) $fail('Enter a markup above 0% (or a multiplier of 1 or more).'); $c['markup'] = $m; }
        }
        if (isset($in['checkout'])) { if ((int) $in['checkout'] && !shop_markup_ok($c['markup'])) $fail('Set your markup first: checkout can\'t open at cost price.'); $c['checkout'] = (int) !empty($in['checkout']); }
        if (isset($in['issue_days'])) $c['issue_days'] = max(1, min(60, (int) $in['issue_days']));
        if (isset($in['buffer'])) $c['buffer'] = max(0, min(12, round((float) $in['buffer'], 2)));
        if (isset($in['buffer'])) $c['buffer_v'] = 1;
        if (isset($in['buffer_sup']) && is_array($in['buffer_sup'])) foreach ($in['buffer_sup'] as $k => $v) if (isset(SHOP_SUPPLIERS[$k])) {   // blank = use the shop-wide buffer
            if ($v === null || trim((string) $v) === '') unset($c['buffer_sup'][$k]); else $c['buffer_sup'][$k] = max(0, min(12, round((float) $v, 2)));
        }
        if (isset($in['remind_days'])) { $rd = array_values(array_unique(array_filter(array_map('intval', preg_split('/[^0-9]+/', (string) $in['remind_days'])), function ($x) { return $x >= 1 && $x <= 60; }))); sort($rd); $c['remind_days'] = $rd; }
        if (isset($in['hold_days'])) $c['hold_days'] = max(1, min(90, (int) $in['hold_days']));
        if (isset($in['extra_day'])) $c['extra_day'] = max(0, min(5, (int) $in['extra_day']));
        if (isset($in['proof_cap'])) $c['proof_cap'] = max(0, min(500, round((float) $in['proof_cap'], 2)));
        if (isset($in['push'])) $c['push'] = (int) !empty($in['push']);
        if (isset($in['email_customers'])) $c['email_customers'] = (int) !empty($in['email_customers']);
        if (isset($in['contact']) && is_array($in['contact'])) {   // blank WhatsApp / phone = hidden from customers (owner 1 Dec)
            $k = $in['contact']; $num = function ($v) use ($fail) { $d = preg_replace('/\D/', '', (string) $v); if (strpos($d, '44') === 0) $d = '0' . substr($d, 2); if ($d !== '' && !preg_match('/^0\d{9,10}$/', $d)) $fail('Please enter a UK number like 07123 456789, or leave it blank.'); return $d; };
            $em = strtolower(trim((string) ($k['email'] ?? ''))); if ($em !== '' && !filter_var($em, FILTER_VALIDATE_EMAIL)) $fail('Please check the email address.');
            $c['contact'] = ['whatsapp' => $num($k['whatsapp'] ?? ''), 'phone' => $num($k['phone'] ?? ''), 'email' => $em !== '' ? $em : 'summar@smrgraphics.co.uk'];
        }
        if (isset($in['delivery_mode'])) $c['delivery_mode'] = $in['delivery_mode'] === 'separate' ? 'separate' : 'free';
        if (isset($in['use_jobs_stripe'])) $c['use_jobs_stripe'] = (int) !empty($in['use_jobs_stripe']);
        if (isset($in['delivery']) && is_array($in['delivery'])) foreach ($in['delivery'] as $s => $r) if (isset(SHOP_SUPPLIERS[$s]) && is_array($r)) {
            $c['delivery'][$s] = array_filter(['fee' => round((float) ($r['fee'] ?? 0), 2), 'freeOverExVat' => round((float) ($r['freeOverExVat'] ?? 0), 2), 'freeOverIncVat' => round((float) ($r['freeOverIncVat'] ?? 0), 2)], function ($v, $k) { return $k === 'fee' || $v > 0; }, ARRAY_FILTER_USE_BOTH);
        }
        if (isset($in['stripe'])) {
            $k = trim((string) $in['stripe']);
            if ($k === '') $c['stripe'] = '';
            elseif (!preg_match('/^(sk|rk)_(live|test)_[A-Za-z0-9]{20,}$/', $k)) $fail('That doesn\'t look like a Stripe secret key. It starts with sk_live_ (or rk_live_ for a restricted key).');
            else $c['stripe'] = mail_encrypt($k);
        }
        if (isset($in['box']) && is_array($in['box'])) {
            $b = $in['box'];
            $c['box']['host'] = mb_substr(trim((string) ($b['host'] ?? $c['box']['host'])), 0, 120);
            $c['box']['email'] = strtolower(mb_substr(trim((string) ($b['email'] ?? $c['box']['email'])), 0, 160));
            if (!empty($b['clear'])) $c['box']['pass'] = '';
            elseif (($b['pass'] ?? '') !== '') $c['box']['pass'] = mail_encrypt((string) $b['pass']);
        }
        if (isset($in['discount']) && is_array($in['discount'])) {   // add / change one code
            $d = $in['discount']; $code = strtoupper(preg_replace('/[^A-Za-z0-9-]/', '', (string) ($d['code'] ?? '')));
            if (strlen($code) < 3) $fail('Codes need at least 3 letters or numbers.');
            if (!empty($d['delete'])) unset($c['discounts'][$code]);
            else {
                $type = ($d['type'] ?? '') === 'fixed' ? 'fixed' : 'percent'; $val = round((float) ($d['value'] ?? 0), 2);
                if ($val <= 0 || ($type === 'percent' && $val > 90)) $fail($type === 'percent' ? 'Use a percentage between 1 and 90.' : 'Enter an amount in pounds.');
                // owner 1 Dec: limited to chosen products and/or categories (none = everything), a start date, minimum spend on those items
                $ids = array_values(array_filter(array_map(function ($x) { return preg_replace('/[^a-z0-9-]/', '', strtolower(trim((string) $x))); }, is_array($d['products'] ?? null) ? $d['products'] : explode(',', (string) ($d['products'] ?? ''))), 'strlen'));
                $cats = array_values(array_filter(array_map(function ($x) { return mb_substr(trim((string) $x), 0, 60); }, is_array($d['cats'] ?? null) ? $d['cats'] : [])));
                $c['discounts'][$code] = ['type' => $type, 'value' => $val, 'min' => max(0, round((float) ($d['min'] ?? 0), 2)), 'from' => !empty($d['from']) ? (int) strtotime($d['from'] . ' 00:00:00') : 0,
                    'until' => !empty($d['until']) ? (int) strtotime($d['until'] . ' 23:59:59') : 0, 'products' => array_slice($ids, 0, 100), 'cats' => array_slice($cats, 0, 30),
                    'max' => max(0, (int) ($d['max'] ?? 0)), 'uses' => (int) ($c['discounts'][$code]['uses'] ?? 0), 'on' => !isset($d['on']) || !empty($d['on'])];
            }
        }
        shop_cfg_save($c);
        json_out(['ok' => true, 'cfg' => shop_cfg_admin()]);
    case 'adm_price_try':   // examples for figures not saved yet (live table in Settings)
        $mm = shop_model_clean((array) ($in['markup'] ?? []));
        if (!$mm) json_out(['ok' => false, 'error' => 'Check the figures.']);
        json_out(['ok' => true, 'examples' => shop_price_examples($mm)]);
    case 'adm_issues':   // problems reported by customers (and logged by the owner)
        $pdo = shop_issues_db();
        if (!empty($in['id'])) {
            $st = $pdo->prepare('SELECT * FROM shop_issues WHERE id = ?'); $st->execute([(int) $in['id']]); $i = $st->fetch(); if (!$i) $fail('Not found.', 404);
            if (isset($in['sup_status'])) {
                $ss = array_key_exists($in['sup_status'], SHOP_ISSUE_ST) ? $in['sup_status'] : 'new';
                $dec = isset($in['decision']) ? mb_substr(trim((string) $in['decision']), 0, 1000) : $i['decision'];
                $closed = in_array($ss, ['reprint', 'refund', 'rejected', 'closed'], true);
                $pdo->prepare('UPDATE shop_issues SET sup_status = ?, decision = ?, status = ?, closed_at = ?, updated = ? WHERE id = ?')->execute([$ss, $dec, $closed ? 'closed' : 'open', $closed ? now() : 0, now(), (int) $i['id']]);
                shop_ev((int) $i['order_id'], 'Problem ' . (int) $i['id'] . ': ' . SHOP_ISSUE_ST[$ss] . ($dec !== '' ? ' · ' . mb_substr($dec, 0, 120) : ''), (int) $i['line_id'], 'owner');
                $st->execute([(int) $i['id']]); $i = $st->fetch();
            }
            json_out(['ok' => true, 'issue' => shop_issue_row($i)]);
        }
        $rows = $pdo->query('SELECT * FROM shop_issues ORDER BY (status = \'open\') DESC, at DESC LIMIT 200')->fetchAll();
        json_out(['ok' => true, 'issues' => array_map('shop_issue_row', $rows), 'labels' => SHOP_ISSUE_ST]);
    case 'adm_box_test':
        $b = shop_box_cfg(); if (!$b) $fail('Fill in the ordering mailbox first.');
        try { $im = new SmrImap($b); $n = $im->select('INBOX'); json_out(['ok' => true, 'count' => $n]); } catch (Throwable $e) { $fail('Mailbox: ' . $e->getMessage()); }
    case 'adm_quote':   // owner price check: what a spec costs and sells for right now
        try { $Q = shop_quote([['pid' => $str('pid', 40), 'sel' => (array) ($in['sel'] ?? []), 'qty' => (int) ($in['qty'] ?? 0), 'days' => $str('days', 10)]]); } catch (Throwable $e) { $fail($e->getMessage()); }
        json_out(['ok' => true, 'quote' => $Q]);
}
$fail('Unknown action', 404);

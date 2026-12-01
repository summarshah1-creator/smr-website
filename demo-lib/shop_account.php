<?php
/* Print shop customer accounts (owner 30 Nov). No passwords: a customer types their email, we email a private
   sign-in link (works once, for 30 minutes), and opening it signs that device in for 30 days (httpOnly cookie).
   An account keeps name, business, phone, delivery addresses and basket progress; orders and saved quotes are found
   by the account's email, so guest orders made with the same email show up as soon as the account exists.
   Emails are always stored lowercase. Rate limits: 3 links per email per hour here, plus per-IP limits in shop/api.php. */
if (!defined('SMR_DEMO')) { http_response_code(403); exit; }

const SHOP_LINK_TTL = 1800;            // sign-in link: 30 minutes, one use
const SHOP_SESS_TTL = 30 * 86400;      // signed in on a device: 30 days
const SHOP_LINKS_PER_EMAIL = 3;        // links per email address per hour
const SHOP_ACCT_COOKIE = 'smr_shop_s';
const SHOP_BASKET_MAX = 200000;        // bytes of basket JSON kept per account

function shop_acct_db(): PDO {
    static $done = false; $pdo = shop_db();
    if ($done) return $pdo;
    $done = true;
    $pdo->exec("CREATE TABLE IF NOT EXISTS shop_accounts (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, first TEXT DEFAULT '', last TEXT DEFAULT '', company TEXT DEFAULT '',
        phone TEXT DEFAULT '', addresses TEXT DEFAULT '[]', basket TEXT DEFAULT '', basket_at INTEGER DEFAULT 0, created INTEGER, seen INTEGER DEFAULT 0)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS shop_signin (id INTEGER PRIMARY KEY, hash TEXT UNIQUE NOT NULL, email TEXT NOT NULL, created INTEGER, expires INTEGER, used INTEGER DEFAULT 0, ip TEXT DEFAULT '')");
    $pdo->exec("CREATE INDEX IF NOT EXISTS shop_signin_e ON shop_signin(email, created)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS shop_sess (hash TEXT PRIMARY KEY, acct_id INTEGER NOT NULL, created INTEGER, expires INTEGER, seen INTEGER DEFAULT 0)");
    $pdo->exec("CREATE INDEX IF NOT EXISTS shop_orders_email ON shop_orders(email)");
    return $pdo;
}
function shop_email_norm(string $e): string {
    $e = strtolower(trim($e));
    return strlen($e) <= 160 && filter_var($e, FILTER_VALIDATE_EMAIL) ? $e : '';
}
function shop_acct_by_email(string $email): ?array { $st = shop_acct_db()->prepare('SELECT * FROM shop_accounts WHERE email = ?'); $st->execute([strtolower($email)]); return $st->fetch() ?: null; }
function shop_acct(int $id): ?array { $st = shop_acct_db()->prepare('SELECT * FROM shop_accounts WHERE id = ?'); $st->execute([$id]); return $st->fetch() ?: null; }
/* anything we hold for this email: an account, a placed order or a saved quote */
function shop_email_known(string $email): bool {
    if (shop_acct_by_email($email)) return true;
    $st = shop_acct_db()->prepare("SELECT COUNT(*) FROM shop_orders WHERE lower(email) = ? AND status != 'pending'"); $st->execute([$email]);
    if ((int) $st->fetchColumn()) return true;
    $st = shop_quotes_db()->prepare('SELECT COUNT(*) FROM shop_quotes WHERE lower(email) = ?'); $st->execute([$email]);
    return (int) $st->fetchColumn() > 0;
}
/* the sign-in email (customer asked for it, so it isn't held back by the "email customers" switch) */
function shop_acct_mail(string $to, string $subject, string $text): bool {
    if (!empty($GLOBALS['SHOP_MAIL_FAKE'])) { $GLOBALS['SHOP_MAIL_SENT'][] = [$to, $subject, $text]; return true; }
    $cfg = mail_cfg(); if (!$cfg) return false;
    try { [$msg] = mail_build($cfg, [$to], [], $subject, $text); smtp_send($cfg, [$to], $msg); return true; } catch (Throwable $e) { return false; }
}
/* Ask for a sign-in link. $create = the customer chose "create my account" (sent even if we hold nothing yet).
   Returns ['sent' => bool, 'why' => …]; the page always shows the same calm answer, so nobody can test which emails we know. */
function shop_signin_request(string $email, bool $create, int $now = 0): array {
    $now = $now ?: now();
    $email = shop_email_norm($email);
    if ($email === '') throw new RuntimeException('Please check your email address.');
    $pdo = shop_acct_db();
    $st = $pdo->prepare('SELECT COUNT(*) FROM shop_signin WHERE email = ? AND created > ?'); $st->execute([$email, $now - 3600]);
    if ((int) $st->fetchColumn() >= SHOP_LINKS_PER_EMAIL) return ['sent' => false, 'why' => 'limit'];
    if (!$create && !shop_email_known($email)) return ['sent' => false, 'why' => 'unknown'];
    $tok = rand_token(24);
    $pdo->prepare('INSERT INTO shop_signin (hash, email, created, expires, ip) VALUES (?,?,?,?,?)')->execute([hash('sha256', $tok), $email, $now, $now + SHOP_LINK_TTL, client_ip()]);
    if (random_int(1, 20) === 1) $pdo->prepare('DELETE FROM shop_signin WHERE expires < ?')->execute([$now - 86400]);
    $acct = shop_acct_by_email($email);
    $url = shop_host() . '/shop/#/account/' . $tok;
    $text = 'Hi' . ($acct && $acct['first'] !== '' ? ' ' . $acct['first'] : '') . ",\n\n"
        . ($acct ? 'Here’s your link to sign in to your SMR Graphics & Print account:' : 'Here’s your link to ' . ($create ? 'create' : 'open') . ' your SMR Graphics & Print account:')
        . "\n\n" . $url . "\n\nIt works once, for the next 30 minutes, and keeps you signed in on that device for 30 days. There’s no password.\n\n"
        . "If you didn’t ask for this, you can ignore this email.\n\nSummar\nSMR Graphics & Print\nsummar@smrgraphics.co.uk · WhatsApp 07931 814538";
    $ok = shop_acct_mail($email, $acct ? 'Your sign-in link' : 'Your account link', $text);
    return ['sent' => $ok, 'why' => $ok ? 'sent' : 'mail', 'token' => $tok];
}
/* Open a sign-in link: one use, before it expires. Makes the account the first time (details from their latest order). */
function shop_signin_redeem(string $tok, int $now = 0): ?array {
    $now = $now ?: now();
    if (!preg_match('/^[A-Za-z0-9_-]{20,64}$/', $tok)) return null;
    $pdo = shop_acct_db();
    $st = $pdo->prepare('SELECT * FROM shop_signin WHERE hash = ?'); $st->execute([hash('sha256', $tok)]); $r = $st->fetch();
    if (!$r || (int) $r['used'] || (int) $r['expires'] < $now) return null;
    $u = $pdo->prepare('UPDATE shop_signin SET used = ? WHERE id = ? AND used = 0'); $u->execute([$now, (int) $r['id']]);
    if ($u->rowCount() !== 1) return null;
    $acct = shop_acct_by_email($r['email']);
    if (!$acct) {
        $o = $pdo->prepare("SELECT first, last, company, phone, deliver FROM shop_orders WHERE lower(email) = ? AND status != 'pending' ORDER BY created DESC LIMIT 1"); $o->execute([$r['email']]); $o = $o->fetch() ?: [];
        $addr = []; $d = json_decode((string) ($o['deliver'] ?? ''), true);
        if (is_array($d) && !empty($d['line1'])) $addr[] = shop_addr_clean($d);
        $pdo->prepare('INSERT OR IGNORE INTO shop_accounts (email, first, last, company, phone, addresses, created, seen) VALUES (?,?,?,?,?,?,?,?)')
            ->execute([$r['email'], (string) ($o['first'] ?? ''), (string) ($o['last'] ?? ''), (string) ($o['company'] ?? ''), (string) ($o['phone'] ?? ''), json_encode(array_values(array_filter($addr))), $now, $now]);
        $acct = shop_acct_by_email($r['email']);
        if ((int) shop_cfg()['push']) shop_push('New shop account', $r['email'], 'shop-acct');
    }
    $sess = rand_token(32);
    $pdo->prepare('INSERT INTO shop_sess (hash, acct_id, created, expires, seen) VALUES (?,?,?,?,?)')->execute([hash('sha256', $sess), (int) $acct['id'], $now, $now + SHOP_SESS_TTL, $now]);
    if (random_int(1, 20) === 1) $pdo->prepare('DELETE FROM shop_sess WHERE expires < ?')->execute([$now]);
    return ['sess' => $sess, 'acct' => $acct];
}
function shop_sess_acct(string $sess, int $now = 0): ?array {
    $now = $now ?: now();
    if (!preg_match('/^[A-Za-z0-9_-]{30,64}$/', $sess)) return null;
    $pdo = shop_acct_db();
    $st = $pdo->prepare('SELECT * FROM shop_sess WHERE hash = ?'); $st->execute([hash('sha256', $sess)]); $s = $st->fetch();
    if (!$s || (int) $s['expires'] < $now) return null;
    if ($now - (int) $s['seen'] > 300) { $pdo->prepare('UPDATE shop_sess SET seen = ? WHERE hash = ?')->execute([$now, $s['hash']]); $pdo->prepare('UPDATE shop_accounts SET seen = ? WHERE id = ?')->execute([$now, (int) $s['acct_id']]); }
    return shop_acct((int) $s['acct_id']);
}
function shop_signout(string $sess): void { shop_acct_db()->prepare('DELETE FROM shop_sess WHERE hash = ?')->execute([hash('sha256', $sess)]); }

function shop_addr_clean($a): ?array {
    if (!is_array($a)) return null;
    $c = function ($k, $n = 120) use ($a) { return mb_substr(trim((string) ($a[$k] ?? '')), 0, $n); };
    $r = ['name' => $c('name', 80), 'line1' => $c('line1'), 'line2' => $c('line2'), 'town' => $c('town', 80), 'postcode' => shop_pc($c('postcode', 10))];
    return $r['line1'] !== '' && $r['town'] !== '' && shop_pc_valid($r['postcode']) ? $r : null;
}
/* name, business, phone, delivery addresses (up to 5) */
function shop_acct_save(array $acct, array $in): array {
    $s = function ($k, $n) use ($in, $acct) { return array_key_exists($k, $in) ? mb_substr(trim((string) $in[$k]), 0, $n) : (string) $acct[$k]; };
    $addr = array_key_exists('addresses', $in) ? array_slice(array_values(array_filter(array_map('shop_addr_clean', (array) $in['addresses']))), 0, 5) : (json_decode($acct['addresses'], true) ?: []);
    $phone = $s('phone', 30);
    if ($phone !== '' && strlen(preg_replace('/\D/', '', $phone)) < 10) throw new RuntimeException('Please check your phone number.');
    shop_acct_db()->prepare('UPDATE shop_accounts SET first = ?, last = ?, company = ?, phone = ?, addresses = ? WHERE id = ?')
        ->execute([$s('first', 60), $s('last', 60), $s('company', 100), $phone, json_encode($addr), (int) $acct['id']]);
    return shop_acct((int) $acct['id']);
}
/* basket progress across devices: the page's basket lines without artwork files (those stay on the device) */
function shop_acct_basket(array $acct, $lines, int $now = 0): int {
    $now = $now ?: now();
    $lines = array_values(array_filter(is_array($lines) ? $lines : [], 'is_array'));
    if (count($lines) > 60) throw new RuntimeException('Too many items.');
    $j = json_encode($lines, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if (strlen($j) > SHOP_BASKET_MAX) throw new RuntimeException('Basket too big to save.');
    shop_acct_db()->prepare('UPDATE shop_accounts SET basket = ?, basket_at = ? WHERE id = ?')->execute([$lines ? $j : '', $lines ? $now : 0, (int) $acct['id']]);
    return $lines ? $now : 0;
}
/* what the account page shows: profile, orders (incl. guest orders made with this email), saved quotes, saved basket */
function shop_acct_view(array $acct, int $now = 0): array {
    $now = $now ?: now(); $pdo = shop_acct_db(); $email = strtolower($acct['email']);
    $st = $pdo->prepare("SELECT * FROM shop_orders WHERE lower(email) = ? AND status != 'pending' ORDER BY created DESC LIMIT 50"); $st->execute([$email]);
    $stage = ['art' => 'We need your artwork', 'proof' => 'Proof on its way', 'design' => 'Being designed', 'to_place' => 'Going to print', 'placed' => 'Being printed', 'printing' => 'Being printed', 'dispatched' => 'On its way', 'delivered' => 'Delivered', 'issue' => 'Problem being looked at', 'cancelled' => 'Cancelled'];
    $rank = array_flip(array_keys($stage));
    $orders = [];
    foreach ($st->fetchAll() as $o) {
        $L = shop_lines((int) $o['id']); $low = null;
        foreach ($L as $l) if ($l['status'] !== 'cancelled' && ($low === null || ($rank[$l['status']] ?? 0) < ($rank[$low] ?? 0))) $low = $l['status'];
        $orders[] = ['no' => $o['no'], 'token' => $o['token'], 'at' => (int) $o['created'] * 1000, 'total' => (int) $o['total'], 'status' => $o['status'],
            'stage' => $o['status'] === 'refunded' ? 'Refunded' : ($low ? $stage[$low] ?? '' : 'Cancelled'),
            'items' => array_map(function ($l) { return $l['name']; }, $L),
            'lines' => array_map(function ($l) { $p = json_decode((string) $l['proof'], true) ?: []; return ['pid' => $l['pid'], 'name' => $l['name'], 'sel' => json_decode((string) $l['sel'], true) ?: [], 'qty' => (int) $l['qty'],
                'approved' => ($p['status'] ?? '') === 'approved', 'art' => count(json_decode((string) $l['files'], true) ?: []) > 0]; }, $L)];
    }
    $st = shop_quotes_db()->prepare('SELECT * FROM shop_quotes WHERE lower(email) = ? ORDER BY created DESC LIMIT 30'); $st->execute([$email]);
    $quotes = array_map(function ($q) { $L = json_decode($q['lines'], true) ?: []; return ['token' => $q['token'], 'at' => (int) $q['created'] * 1000, 'until' => (int) $q['until'] * 1000, 'total' => (int) $q['total'], 'items' => array_map(function ($l) { return (string) ($l['name'] ?? ''); }, $L)]; }, $st->fetchAll());
    return ['email' => $acct['email'], 'first' => $acct['first'], 'last' => $acct['last'], 'company' => $acct['company'], 'phone' => $acct['phone'],
        'addresses' => json_decode($acct['addresses'], true) ?: [], 'orders' => $orders, 'quotes' => $quotes,
        'basket' => $acct['basket'] !== '' ? json_decode($acct['basket'], true) : [], 'basket_at' => (int) $acct['basket_at'] * 1000];
}

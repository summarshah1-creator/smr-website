<?php
/* TutorBook API bootstrap: config, SQLite document store, sessions, CSRF, rate limits, JSON, HTTP and email helpers. */
declare(strict_types=1);

if (!file_exists(__DIR__ . '/config.php')) { copy(__DIR__ . '/config.sample.php', __DIR__ . '/config.php'); }
require __DIR__ . '/config.php';

date_default_timezone_set(TB_TIMEZONE);
error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('log_errors', '1');

function tb_private(string $sub = ''): string {
    $dir = rtrim(TB_PRIVATE_DIR, '/');
    if (!is_dir($dir)) { @mkdir($dir, 0700, true); }
    if (!is_dir($dir) || !is_writable($dir)) { json_out(['error' => 'The private data folder is missing or not writable. Check TB_PRIVATE_DIR in api/config.php.'], 500); }
    if ($sub !== '') { $p = $dir . '/' . $sub; if (!is_dir($p)) @mkdir($p, 0700, true); return $p; }
    return $dir;
}
ini_set('error_log', tb_private('logs') . '/php-error.log');

/* ---------- JSON ---------- */
function json_out(array $data, int $code = 200): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: same-origin');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
    exit;
}
final class ApiError extends Exception {}
function fail(string $msg, int $code = 400): never { throw new ApiError($msg, $code); }

/* ---------- database: one table of JSON documents per collection, plus key/value ---------- */
function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $file = tb_private() . '/tutorbook.sqlite';
    $pdo = new PDO('sqlite:' . $file, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $pdo->exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000;');
    $pdo->exec('CREATE TABLE IF NOT EXISTS docs (coll TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY (coll, id))');
    $pdo->exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS hits (k TEXT NOT NULL, at INTEGER NOT NULL)');
    $pdo->exec('CREATE INDEX IF NOT EXISTS hits_k ON hits (k, at)');
    if (!kv_get('installed')) install();
    elseif (TB_SEED_DEMO && (int)kv_get('shop_seed', 1) < 3) shop_seed_upgrade();
    return $pdo;
}
function kv_get(string $k, $def = null) { $s = db()->prepare('SELECT v FROM kv WHERE k = ?'); $s->execute([$k]); $v = $s->fetchColumn(); return $v === false ? $def : json_decode($v, true); }
function kv_set(string $k, $v): void { db()->prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')->execute([$k, json_encode($v, JSON_UNESCAPED_UNICODE)]); }

$GLOBALS['__C'] = [];
function all(string $coll): array {
    if (!isset($GLOBALS['__C'][$coll])) {
        $s = db()->prepare('SELECT id, data FROM docs WHERE coll = ? ORDER BY rowid');
        $s->execute([$coll]);
        $rows = [];
        foreach ($s as $r) $rows[$r['id']] = json_decode($r['data'], true);
        $GLOBALS['__C'][$coll] = $rows;
    }
    return $GLOBALS['__C'][$coll];
}
function rows(string $coll): array { return array_values(all($coll)); }
function get(string $coll, ?string $id): ?array { if (!$id) return null; $a = all($coll); return $a[$id] ?? null; }
function put(string $coll, array $row): array {
    if (empty($row['id'])) $row['id'] = uid(substr($coll, 0, 3));
    $now = gmdate('Y-m-d\TH:i:s.v\Z');
    $row['updatedAt'] = $now; if (empty($row['createdAt'])) $row['createdAt'] = $now;
    all($coll);
    $GLOBALS['__C'][$coll][$row['id']] = $row;
    db()->prepare('INSERT INTO docs (coll, id, data, updated) VALUES (?, ?, ?, ?) ON CONFLICT(coll, id) DO UPDATE SET data = excluded.data, updated = excluded.updated')
        ->execute([$coll, $row['id'], json_encode($row, JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION), time()]);
    return $row;
}
function del(string $coll, string $id): void { all($coll); unset($GLOBALS['__C'][$coll][$id]); db()->prepare('DELETE FROM docs WHERE coll = ? AND id = ?')->execute([$coll, $id]); }
function where(string $coll, callable $fn): array { return array_values(array_filter(rows($coll), $fn)); }
function first_where(string $coll, callable $fn): ?array { foreach (rows($coll) as $r) if ($fn($r)) return $r; return null; }
function uid(string $p): string { return $p . '_' . bin2hex(random_bytes(6)); }
function iso(?int $t = null): string { return gmdate('Y-m-d\TH:i:s\Z', $t ?? time()); }
function settings(): array { return get('settings', 'settings') ?? ['id' => 'settings']; }
function keys(string $service): array { $k = kv_get('keys', []); return $k[$service] ?? []; }

/* ---------- install ---------- */
function install(): void {
    $pdo = db();
    $pdo->beginTransaction();
    $seedFile = __DIR__ . '/seed-demo.json';
    if (TB_SEED_DEMO && file_exists($seedFile)) {
        $seed = json_decode((string)file_get_contents($seedFile), true) ?: [];
        foreach ($seed as $coll => $list) {
            if (!is_array($list) || !preg_match('/^[a-z]+$/i', (string)$coll)) continue;
            foreach ($list as $row) {
                if ($coll === 'users') { $row['passHash'] = password_hash((string)($row['password'] ?? bin2hex(random_bytes(8))), PASSWORD_BCRYPT); if (isset($row['pin'])) { $row['pinHash'] = password_hash((string)$row['pin'], PASSWORD_BCRYPT); } unset($row['password'], $row['pin']); }
                put($coll, $row);
            }
        }
    } else {
        put('settings', ['id' => 'settings', 'modules' => [], 'terms' => [], 'holidayCourses' => [], 'exams' => [], 'bankHolidays' => [], 'video' => [], 'integrations' => []]);
        $b = put('branches', ['name' => 'Main centre', 'address' => '']);
        put('branches', ['name' => 'Online', 'address' => 'Online classroom']);
        $s = put('staff', ['name' => TB_OWNER_NAME, 'role' => 'owner', 'subjects' => [], 'levels' => [], 'colour' => '#6A03B4', 'email' => TB_OWNER_EMAIL, 'branchId' => $b['id'], 'leaveAllowance' => 28, 'contractHours' => 37.5]);
        put('users', ['role' => 'owner', 'name' => TB_OWNER_NAME, 'email' => TB_OWNER_EMAIL, 'staffId' => $s['id'], 'passHash' => password_hash(TB_OWNER_PASSWORD, PASSWORD_BCRYPT), 'pinHash' => password_hash(TB_OWNER_PIN, PASSWORD_BCRYPT)]);
    }
    kv_set('installed', ['at' => time(), 'demo' => TB_SEED_DEMO]);
    kv_set('shop_seed', 3);
    $pdo->commit();
}

/* Demo installs made before the shop was finished: bring in missing products and replace "coming soon" ones. Runs once. */
function shop_seed_upgrade(): void {
    $seed = json_decode((string)@file_get_contents(__DIR__ . '/seed-demo.json'), true) ?: [];
    foreach (['products', 'services'] as $coll) {
        foreach (($seed[$coll] ?? []) as $row) {
            if (empty($row['id'])) continue;
            $have = get($coll, (string)$row['id']);
            if (!$have || ($coll === 'products' && (($have['stock'] ?? null) === 0 || ($have['badge'] ?? '') === 'Coming soon'))) put($coll, $row);
            elseif ($coll === 'products' && ($have['img'] ?? '') !== ($row['img'] ?? '') && str_starts_with((string)($have['img'] ?? ''), 'assets/')) { $have['img'] = $row['img']; put($coll, $have); }
        }
    }
    kv_set('shop_seed', 3);
}

/* ---------- session + CSRF ---------- */
function session_boot(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_save_path(tb_private('sessions'));
    session_name('tb_sess');
    session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 30, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']), 'httponly' => true, 'samesite' => 'Lax']);
    ini_set('session.gc_maxlifetime', (string)(60 * 60 * 24 * 30));
    session_start();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(20));
}
function csrf_check(): void {
    $h = $_SERVER['HTTP_X_CSRF'] ?? '';
    if (!hash_equals($_SESSION['csrf'] ?? '', $h)) fail('Your session expired. Refresh the page and try again.', 419);
}
function me(): ?array { $id = $_SESSION['userId'] ?? null; return $id ? get('users', $id) : null; }
function session_info(): ?array { $u = me(); return $u ? ['userId' => $u['id'], 'role' => $u['role'], 'at' => time() * 1000] : null; }
function is_staff(?array $u): bool { return $u && in_array($u['role'], ['tutor', 'office', 'manager', 'owner', 'admin'], true); }
function is_manager(?array $u): bool { return $u && in_array($u['role'], ['manager', 'owner', 'admin'], true); }
function is_owner(?array $u): bool { return $u && in_array($u['role'], ['owner', 'admin'], true); }
function need(string $what): array {
    $u = me(); if (!$u) fail('Please sign in.', 401);
    if ($what === 'staff' && !is_staff($u)) fail('Staff only.', 403);
    if ($what === 'manager' && !is_manager($u)) fail('Managers only.', 403);
    if ($what === 'owner' && !is_owner($u)) fail('Only the owner can do that.', 403);
    return $u;
}

/* ---------- staff privileges (mirrors TBPerms in assets/js/store.js) ----------
   users[].perms is a list of privilege keys. With no list the role preset applies. The owner always has everything. */
const PERM_KEYS = ['forms', 'enquiries', 'families', 'classes', 'billing', 'shop', 'bookings', 'social', 'reviews', 'reports', 'safeguarding', 'gdpr', 'content', 'settings', 'staff'];
function perm_presets(): array {
    return ['owner' => PERM_KEYS, 'admin' => PERM_KEYS, 'manager' => array_values(array_diff(PERM_KEYS, ['settings'])), 'office' => ['forms', 'enquiries', 'families', 'bookings', 'shop'], 'tutor' => []];
}
function user_perms(?array $u): array {
    if (!is_staff($u)) return [];
    if (is_owner($u)) return PERM_KEYS;
    if (isset($u['perms']) && is_array($u['perms'])) return array_values(array_intersect($u['perms'], PERM_KEYS));
    return perm_presets()[$u['role']] ?? [];
}
function has_perm(?array $u, string $p): bool { return is_owner($u) || in_array($p, user_perms($u), true); }
function has_any_perm(?array $u): bool { return count(user_perms($u)) > 0; }
function need_perm(string $p): array { $u = need('staff'); if (!has_perm($u, $p)) fail('Ask the owner for access to this.', 403); return $u; }
function notify_perm(string $p, string $text, string $link = ''): void { foreach (where('users', fn($u) => has_perm($u, $p)) as $u) notify_user($u['id'], $text, $link); }

/* ---------- rate limits ---------- */
function client_ip(): string { return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'; }
function rate_limit(string $key, int $max, int $windowSec, string $msg = 'Too many requests. Please wait a moment.'): void {
    $k = $key . '|' . client_ip(); $now = time();
    db()->prepare('DELETE FROM hits WHERE at < ?')->execute([$now - 3600]);
    $s = db()->prepare('SELECT COUNT(*) FROM hits WHERE k = ? AND at > ?'); $s->execute([$k, $now - $windowSec]);
    if ((int)$s->fetchColumn() >= $max) fail($msg, 429);
    db()->prepare('INSERT INTO hits (k, at) VALUES (?, ?)')->execute([$k, $now]);
}

/* ---------- helpers ---------- */
function norm($s): string { return trim((string)($s ?? '')); }
function money_fmt(int $p): string { return '£' . number_format($p / 100, 2); }
function brand(): array {
    static $b = null; if ($b !== null) return $b;
    $raw = @file_get_contents(dirname(__DIR__) . '/brand.js') ?: '';
    $i = strpos($raw, '{'); $j = strrpos($raw, '}');
    $b = ($i !== false && $j !== false) ? (json_decode(substr($raw, $i, $j - $i + 1), true) ?: []) : [];
    return $b;
}
function notify_user(string $userId, string $text, string $link = ''): void { put('notifications', ['userId' => $userId, 'text' => $text, 'link' => $link, 'at' => iso(), 'read' => false]); }
function notify_role(string $role, string $text, string $link = ''): void { foreach (where('users', fn($u) => $u['role'] === $role || ($role === 'admin' && in_array($u['role'], ['owner', 'manager'], true))) as $u) notify_user($u['id'], $text, $link); }
function notify_family(string $fid, string $text, string $link = ''): void { foreach (where('users', fn($u) => ($u['familyId'] ?? '') === $fid && $u['role'] === 'parent') as $u) notify_user($u['id'], $text, $link); }

/* ---------- outgoing HTTP (Daily, Stripe, Ayrshare, Meta, Google, Trustpilot) ---------- */
function http(string $method, string $url, array $headers = [], $body = null, bool $form = false): array {
    $ch = curl_init($url);
    $h = $headers;
    if ($body !== null) { if ($form) { $body = http_build_query($body); $h[] = 'Content-Type: application/x-www-form-urlencoded'; } elseif (!is_string($body)) { $body = json_encode($body); $h[] = 'Content-Type: application/json'; } curl_setopt($ch, CURLOPT_POSTFIELDS, $body); }
    curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => $h, CURLOPT_TIMEOUT => 20]);
    $res = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); $err = curl_error($ch); curl_close($ch);
    if ($res === false) fail('Could not reach the service: ' . $err, 502);
    $j = json_decode((string)$res, true);
    return ['code' => $code, 'json' => is_array($j) ? $j : [], 'raw' => (string)$res];
}

/* ---------- email: SMTP when set in Admin > Settings, otherwise PHP mail() ---------- */
function send_mail(string $to, string $subject, string $text): bool {
    // Optional (demo copies): TB_MAIL_MAP sends the business's own mail somewhere else ('' = drop it); *.example addresses are never mailed.
    if (defined('TB_MAIL_MAP')) { $lt = strtolower(trim($to)); if (array_key_exists($lt, TB_MAIL_MAP)) { if (!TB_MAIL_MAP[$lt]) return true; $subject = '[for ' . $lt . '] ' . $subject; $to = TB_MAIL_MAP[$lt]; } elseif (str_ends_with($lt, '.example')) return true; }
    $from = TB_MAIL_FROM;
    $k = keys('smtp');
    $headers = "From: " . brand()['name'] . " <$from>\r\nReply-To: $from\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\n";
    if (empty($k['host'])) return @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $text, $headers);
    $fp = @stream_socket_client('tcp://' . $k['host'] . ':' . ($k['port'] ?? 587), $en, $es, 15);
    if (!$fp) { error_log('SMTP connect failed: ' . $es); return false; }
    $r = function () use ($fp) { $d = ''; while (($l = fgets($fp, 515)) !== false) { $d .= $l; if (isset($l[3]) && $l[3] === ' ') break; } return $d; };
    $w = function (string $c) use ($fp, $r) { fwrite($fp, $c . "\r\n"); return $r(); };
    $r(); $w('EHLO ' . (parse_url(TB_APP_URL, PHP_URL_HOST) ?: 'localhost'));
    $w('STARTTLS'); stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
    $w('EHLO ' . (parse_url(TB_APP_URL, PHP_URL_HOST) ?: 'localhost'));
    $w('AUTH LOGIN'); $w(base64_encode($k['user'] ?? '')); $ok = $w(base64_encode($k['pass'] ?? ''));
    if (!str_starts_with($ok, '235')) { fclose($fp); error_log('SMTP auth failed'); return false; }
    $w("MAIL FROM:<$from>"); $w("RCPT TO:<$to>"); $w('DATA');
    $msg = "To: $to\r\nSubject: =?UTF-8?B?" . base64_encode($subject) . "?=\r\n" . $headers . "\r\n" . str_replace("\n.", "\n..", str_replace("\r\n", "\n", $text));
    $res = $w(str_replace("\n", "\r\n", $msg) . "\r\n."); $w('QUIT'); fclose($fp);
    return str_starts_with($res, '250');
}

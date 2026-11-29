<?php
/* SMR Toolkit (owner 29 Nov): free all-in-one business tools by SMR Digital at smrgraphics.co.uk/toolkit.
   Accounts (email + password), one business profile that fills every tool, a free link page at /@handle.
   No outside ads: the only thing promoted is SMR's own services. Every sign-up lands in SMR Admin → Leads.
   Tables: tk_users, tk_sess, tk_resets, tk_biz (one per user, JSON profile), tk_events. Logos: private_dir()/toolkit/<uid>.<ext>. */
if (!defined('SMR_DEMO')) { http_response_code(404); exit; }
require_once __DIR__ . '/bootstrap.php';

const TK_COOKIE = 'smr_tk';
const TK_DAYS = 90;
const TK_RESERVED = ['admin','smr','smrdigital','smrgraphics','smrstudios','toolkit','api','login','signup','help','support','www','mail','demo','hub','player','plates','digital','graphics','marketing','about','terms','privacy','settings','account'];

function tk_db(): PDO {
    static $ok = false; $pdo = db();
    if (!$ok) {
        $pdo->exec("CREATE TABLE IF NOT EXISTS tk_users (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, pass TEXT NOT NULL, name TEXT DEFAULT '', tips INTEGER DEFAULT 0, src TEXT DEFAULT '', created INTEGER, last INTEGER)");
        $pdo->exec("CREATE TABLE IF NOT EXISTS tk_sess (id TEXT PRIMARY KEY, uid INTEGER NOT NULL, csrf TEXT NOT NULL, created INTEGER, expires INTEGER)");
        $pdo->exec("CREATE TABLE IF NOT EXISTS tk_resets (id TEXT PRIMARY KEY, uid INTEGER NOT NULL, expires INTEGER)");
        $pdo->exec("CREATE TABLE IF NOT EXISTS tk_biz (uid INTEGER PRIMARY KEY, handle TEXT UNIQUE, data TEXT NOT NULL DEFAULT '{}', logo INTEGER DEFAULT 0, live INTEGER DEFAULT 0, views INTEGER DEFAULT 0, updated INTEGER)");
        $pdo->exec("CREATE TABLE IF NOT EXISTS tk_events (id INTEGER PRIMARY KEY, at INTEGER, uid INTEGER DEFAULT 0, ev TEXT, val TEXT DEFAULT '')");
        $pdo->exec("CREATE TABLE IF NOT EXISTS tk_stats (uid INTEGER NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, k TEXT NOT NULL DEFAULT '', src TEXT NOT NULL DEFAULT '', n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (uid, day, kind, k, src))");
        $ok = true;
    }
    return $pdo;
}
function tk_dir(): string { $d = private_dir() . '/toolkit'; if (!is_dir($d)) @mkdir($d, 0750, true); return $d; }
function tk_ev(int $uid, string $ev, string $val = ''): void {
    tk_db()->prepare('INSERT INTO tk_events (at, uid, ev, val) VALUES (?,?,?,?)')->execute([now(), $uid, substr($ev, 0, 30), substr($val, 0, 300)]);
}

/* ---------- sessions ---------- */
function tk_session(): ?array {
    $raw = (string) ($_COOKIE[TK_COOKIE] ?? '');
    if (!preg_match('/^[A-Za-z0-9_-]{30,64}$/', $raw)) return null;
    $st = tk_db()->prepare('SELECT s.csrf, u.* FROM tk_sess s JOIN tk_users u ON u.id = s.uid WHERE s.id = ? AND s.expires > ?');
    $st->execute([hash('sha256', $raw), now()]);
    $r = $st->fetch();
    return $r ?: null;
}
function tk_login(int $uid): string {
    $raw = rand_token(32); $csrf = rand_token(18); $exp = now() + TK_DAYS * 86400;
    $pdo = tk_db();
    $pdo->prepare('INSERT INTO tk_sess (id, uid, csrf, created, expires) VALUES (?,?,?,?,?)')->execute([hash('sha256', $raw), $uid, $csrf, now(), $exp]);
    $pdo->prepare('UPDATE tk_users SET last = ? WHERE id = ?')->execute([now(), $uid]);
    if (random_int(1, 20) === 1) $pdo->prepare('DELETE FROM tk_sess WHERE expires < ?')->execute([now()]);
    set_cookie(TK_COOKIE, $raw, $exp, '/', 'Lax');
    return $csrf;
}
function tk_logout(): void {
    $raw = (string) ($_COOKIE[TK_COOKIE] ?? '');
    if ($raw !== '') tk_db()->prepare('DELETE FROM tk_sess WHERE id = ?')->execute([hash('sha256', $raw)]);
    set_cookie(TK_COOKIE, '', 1, '/', 'Lax');
}

/* ---------- business profile ---------- */
const TK_FIELDS = [   // field => max length
    'biz' => 80, 'type' => 30, 'about' => 160, 'phone' => 20, 'wa' => 20, 'waMsg' => 200, 'email' => 120, 'address' => 200, 'postcode' => 12,
    'hours' => 400, 'website' => 200, 'instagram' => 60, 'tiktok' => 60, 'facebook' => 200, 'review' => 300, 'maps' => 300, 'menu' => 300,
    'booking' => 300, 'order' => 300, 'colour' => 7, 'theme' => 6, 'hrsj' => 600, 'cta' => 40,
];
const TK_BUTTONS = ['wa', 'call', 'order', 'menu', 'booking', 'website', 'instagram', 'tiktok', 'facebook', 'maps', 'review', 'email'];

function tk_clean_url(string $u): string {
    $u = trim($u);
    if ($u === '') return '';
    if (!preg_match('#^https?://#i', $u)) $u = 'https://' . $u;
    return filter_var($u, FILTER_VALIDATE_URL) && preg_match('#^https?://[^\s"<>]+$#i', $u) ? $u : '';
}
function tk_clean(array $in): array {
    $out = [];
    foreach (TK_FIELDS as $k => $max) {
        $v = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', (string) ($in[$k] ?? '')));
        $v = mb_substr($v, 0, $max);
        if (in_array($k, ['website', 'facebook', 'review', 'maps', 'menu', 'booking', 'order'], true)) $v = tk_clean_url($v);
        if ($k === 'colour' && !preg_match('/^#[0-9a-fA-F]{6}$/', $v)) $v = '';
        if ($k === 'theme' && !in_array($v, ['dark', 'light'], true)) $v = 'dark';
        if (in_array($k, ['instagram', 'tiktok'], true)) $v = preg_replace('/[^A-Za-z0-9._]/', '', ltrim(preg_replace('#^https?://[^/]+/@?#i', '', $v), '@'));
        if ($k === 'email' && $v !== '' && !filter_var($v, FILTER_VALIDATE_EMAIL)) $v = '';
        $out[$k] = $v;
    }
    $btn = [];
    foreach ((array) ($in['buttons'] ?? []) as $b) if (in_array($b, TK_BUTTONS, true) && !in_array($b, $btn, true)) $btn[] = $b;
    $out['buttons'] = $btn;
    $extra = [];
    foreach (array_slice((array) ($in['links'] ?? []), 0, 6) as $l) {
        $t = mb_substr(trim((string) ($l['t'] ?? '')), 0, 40); $u = tk_clean_url((string) ($l['u'] ?? ''));
        if ($t !== '' && $u !== '') $extra[] = ['t' => $t, 'u' => $u];
    }
    $out['links'] = $extra;
    return $out;
}
function tk_biz(int $uid): array {
    $st = tk_db()->prepare('SELECT * FROM tk_biz WHERE uid = ?'); $st->execute([$uid]);
    $r = $st->fetch();
    if (!$r) { tk_db()->prepare('INSERT INTO tk_biz (uid, data, updated) VALUES (?, ?, ?)')->execute([$uid, '{}', now()]); return ['uid' => $uid, 'handle' => null, 'data' => [], 'logo' => 0, 'live' => 0, 'views' => 0]; }
    $r['data'] = json_decode($r['data'], true) ?: [];
    return $r;
}
function tk_handle_ok(string $h): bool { return (bool) preg_match('/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/', $h) && !in_array($h, TK_RESERVED, true); }
function tk_handle_suggest(string $name): string {
    $h = strtolower(preg_replace('/[^a-z0-9]+/i', '', iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $name) ?: $name));
    $h = substr($h, 0, 26);
    if (strlen($h) < 3) $h = 'shop' . random_int(100, 999);
    $base = $h; $i = 2;
    while (!tk_handle_ok($h) || tk_handle_taken($h, 0)) { $h = substr($base, 0, 24) . $i++; if ($i > 200) break; }
    return $h;
}
function tk_handle_taken(string $h, int $uid): bool {
    $st = tk_db()->prepare('SELECT uid FROM tk_biz WHERE handle = ? AND uid != ?'); $st->execute([$h, $uid]);
    return (bool) $st->fetchColumn();
}
function tk_logo_path(int $uid): ?string {
    foreach (['webp', 'png', 'jpg'] as $e) { $p = tk_dir() . '/' . $uid . '.' . $e; if (is_file($p)) return $p; }
    return null;
}
/* The buttons on the public page, in order, from the profile. */
function tk_page_buttons(array $d): array {
    $wa = preg_replace('/\D/', '', (string) ($d['wa'] ?? ''));
    if (strpos($wa, '0') === 0) $wa = '44' . substr($wa, 1);
    $tel = preg_replace('/[^\d+]/', '', (string) ($d['phone'] ?? ''));
    $maps = (string) ($d['maps'] ?? '');
    if ($maps === '' && trim(($d['address'] ?? '') . ($d['postcode'] ?? '')) !== '') $maps = 'https://www.google.com/maps/search/?api=1&query=' . rawurlencode(trim(($d['biz'] ?? '') . ' ' . ($d['address'] ?? '') . ' ' . ($d['postcode'] ?? '')));
    $all = [
        'wa' => $wa ? ['Message us on WhatsApp', 'https://wa.me/' . $wa . (($d['waMsg'] ?? '') !== '' ? '?text=' . rawurlencode($d['waMsg']) : '')] : null,
        'call' => $tel ? ['Call us', 'tel:' . $tel] : null,
        'order' => ($d['order'] ?? '') ? ['Order online', $d['order']] : null,
        'menu' => ($d['menu'] ?? '') ? ['See the menu', $d['menu']] : null,
        'booking' => ($d['booking'] ?? '') ? ['Book now', $d['booking']] : null,
        'website' => ($d['website'] ?? '') ? ['Our website', $d['website']] : null,
        'instagram' => ($d['instagram'] ?? '') ? ['Instagram', 'https://instagram.com/' . $d['instagram']] : null,
        'tiktok' => ($d['tiktok'] ?? '') ? ['TikTok', 'https://www.tiktok.com/@' . $d['tiktok']] : null,
        'facebook' => ($d['facebook'] ?? '') ? ['Facebook', $d['facebook']] : null,
        'maps' => $maps ? ['Find us', $maps] : null,
        'review' => ($d['review'] ?? '') ? ['Leave us a review', $d['review']] : null,
        'email' => ($d['email'] ?? '') ? ['Email us', 'mailto:' . $d['email']] : null,
    ];
    $order = $d['buttons'] ?? [];
    if (!$order) $order = TK_BUTTONS;
    $out = [];
    foreach ($order as $k) if (!empty($all[$k])) $out[] = ['k' => $k, 't' => $all[$k][0], 'u' => $all[$k][1]];
    foreach ($d['links'] ?? [] as $l) $out[] = ['k' => 'link', 't' => $l['t'], 'u' => $l['u']];
    return $out;
}

/* A new sign-up goes into SMR Admin → Leads (status new, follow up tomorrow) with a push. */
function tk_lead(string $name, string $business, string $email, string $phone, string $what, string $notes): void {
    try {
        require_once __DIR__ . '/clients.php';
        $pdo = cl_db();
        $pdo->prepare('INSERT INTO leads (name, business, phone, email, what, source, status, next_at, next_what, notes, via, created, updated) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
            ->execute([$name, $business, $phone, $email, $what, 'SMR Toolkit', 'new', strtotime('tomorrow 10:00'), 'Say hello: they joined the toolkit', $notes, 'toolkit', now(), now()]);
    } catch (Throwable $e) {}
    try { require_once __DIR__ . '/push.php'; push_all('SMR Toolkit: ' . $what, trim($business . ($name !== '' ? ' · ' . $name : '')), '/demo-admin/#leads', 'tk-' . md5($email . $what)); } catch (Throwable $e) {}
}

/* ---------- website check ---------- */
/* Public addresses only (no fetching our own server or private networks). Returns a pinned IP or ''. */
function tk_public_ip(string $host): string {
    $ips = @gethostbynamel($host) ?: [];
    foreach ($ips as $ip) if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) return '';
    return $ips[0] ?? '';
}
/* One GET (no automatic redirects), max 2 MB. */
function tk_get(string $url, int $max = 2097152, bool $body = true): array {
    $h = strtolower((string) parse_url($url, PHP_URL_HOST)); $port = parse_url($url, PHP_URL_PORT) ?: (stripos($url, 'https:') === 0 ? 443 : 80);
    $ip = tk_public_ip($h);
    if ($ip === '') return ['err' => 'blocked'];
    $buf = ''; $hdr = [];
    $c = curl_init($url);
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => false, CURLOPT_FOLLOWLOCATION => false, CURLOPT_TIMEOUT => 10, CURLOPT_CONNECTTIMEOUT => 6, CURLOPT_NOBODY => !$body,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS, CURLOPT_RESOLVE => [$h . ':' . $port . ':' . $ip], CURLOPT_ENCODING => '',
        CURLOPT_USERAGENT => 'Mozilla/5.0 (compatible; SMR-Toolkit-WebsiteCheck/1.0; +https://smrgraphics.co.uk/toolkit)',
        CURLOPT_HEADERFUNCTION => function ($c, $l) use (&$hdr) { $p = strpos($l, ':'); if ($p) $hdr[strtolower(trim(substr($l, 0, $p)))] = trim(substr($l, $p + 1)); return strlen($l); },
        CURLOPT_WRITEFUNCTION => function ($c, $d) use (&$buf, $max) { $buf .= $d; return strlen($buf) > $max ? 0 : strlen($d); }]);
    curl_exec($c);
    $i = curl_getinfo($c); $e = curl_errno($c); curl_close($c);
    return ['code' => (int) $i['http_code'], 'hdr' => $hdr, 'body' => $buf, 'ttfb' => (float) ($i['starttransfer_time'] ?? 0), 'total' => (float) ($i['total_time'] ?? 0), 'size' => strlen($buf), 'err' => $e && $e !== 23 ? 'fetch' : ''];
}
function tk_follow(string $url, int $hops = 5): array {
    $t0 = microtime(true); $chain = [];
    for ($i = 0; $i <= $hops; $i++) {
        $r = tk_get($url);
        $chain[] = $url;
        if (!empty($r['err'])) return $r + ['url' => $url, 'chain' => $chain];
        if ($r['code'] >= 300 && $r['code'] < 400 && !empty($r['hdr']['location'])) {
            $loc = $r['hdr']['location'];
            if (!preg_match('#^https?://#i', $loc)) { $b = parse_url($url); $loc = $b['scheme'] . '://' . $b['host'] . (strpos($loc, '/') === 0 ? '' : '/') . $loc; }
            $url = $loc; continue;
        }
        $r['url'] = $url; $r['chain'] = $chain; $r['total'] = microtime(true) - $t0;
        return $r;
    }
    return ['err' => 'loop', 'url' => $url, 'chain' => $chain];
}
function tk_ssl_expiry(string $host): int {
    if (tk_public_ip($host) === '') return 0;
    $ctx = stream_context_create(['ssl' => ['capture_peer_cert' => true, 'verify_peer' => false, 'verify_peer_name' => false, 'SNI_enabled' => true, 'peer_name' => $host]]);
    $s = @stream_socket_client('ssl://' . $host . ':443', $en, $es, 8, STREAM_CLIENT_CONNECT, $ctx);
    if (!$s) return 0;
    $p = stream_context_get_params($s); fclose($s);
    $cert = $p['options']['ssl']['peer_certificate'] ?? null;
    $x = $cert ? openssl_x509_parse($cert) : null;
    return (int) ($x['validTo_time_t'] ?? 0);
}
function tk_reg_domain(string $host): string {
    $p = explode('.', preg_replace('/^www\./', '', $host)); $n = count($p);
    if ($n >= 3 && $p[$n - 1] === 'uk' && in_array($p[$n - 2], ['co', 'org', 'me', 'ltd', 'plc', 'net', 'ac', 'gov', 'sch', 'nhs', 'police'], true)) return implode('.', array_slice($p, -3));
    return implode('.', array_slice($p, -2));
}
function tk_domain_expiry(string $d): int {
    $tld = substr($d, strrpos($d, '.') + 1);
    $url = $tld === 'uk' ? 'https://rdap.nominet.uk/uk/domain/' . $d : ($tld === 'com' ? 'https://rdap.verisign.com/com/v1/domain/' . $d : 'https://rdap.org/domain/' . $d);
    $c = curl_init($url);
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 3, CURLOPT_HTTPHEADER => ['Accept: application/rdap+json'], CURLOPT_USERAGENT => 'SMR-Toolkit/1.0']);
    $j = json_decode((string) curl_exec($c), true); curl_close($c);
    foreach ((array) ($j['events'] ?? []) as $e) if (($e['eventAction'] ?? '') === 'expiration') return (int) strtotime((string) $e['eventDate']);
    return 0;
}
function tk_webcheck(string $url): array {
    $host = strtolower((string) parse_url($url, PHP_URL_HOST));
    if (tk_public_ip($host) === '') return ['ok' => false, 'host' => $host, 'why' => 'We couldn\'t find that website. Check the address is spelt right.'];
    $r = tk_follow('https://' . $host . '/');
    $httpsWorks = empty($r['err']) && $r['code'] > 0;
    if (!$httpsWorks) $r = tk_follow('http://' . $host . '/');
    $out = ['host' => $host, 'ok' => empty($r['err']) && $r['code'] >= 200 && $r['code'] < 400, 'code' => (int) ($r['code'] ?? 0), 'final' => $r['url'] ?? '',
        'https' => $httpsWorks && stripos((string) ($r['url'] ?? ''), 'https://') === 0];
    // does plain http:// send people to https:// ?
    $h = tk_get('http://' . $host . '/', 2048, false);
    $out['httpRedirect'] = isset($h['hdr']['location']) && stripos($h['hdr']['location'], 'https://') === 0;
    $out['sslExpires'] = $httpsWorks ? tk_ssl_expiry(parse_url((string) $out['final'], PHP_URL_HOST) ?: $host) : 0;
    $out['ttfb'] = round((float) ($r['ttfb'] ?? 0), 2); $out['total'] = round((float) ($r['total'] ?? 0), 2); $out['size'] = (int) ($r['size'] ?? 0);
    $html = (string) ($r['body'] ?? '');
    $out['viewport'] = (bool) preg_match('/<meta[^>]+name=["\']?viewport/i', $html);
    $out['title'] = preg_match('/<title[^>]*>(.*?)<\/title>/is', $html, $m) ? mb_substr(trim(html_entity_decode(strip_tags($m[1]), ENT_QUOTES, 'UTF-8')), 0, 120) : '';
    $out['desc'] = (bool) preg_match('/<meta[^>]+name=["\']?description["\']?[^>]+content=["\'][^"\']{10,}/i', $html) || (bool) preg_match('/<meta[^>]+content=["\'][^"\']{10,}["\'][^>]+name=["\']?description/i', $html);
    $out['favicon'] = (bool) preg_match('/<link[^>]+rel=["\'][^"\']*icon/i', $html);
    if (!$out['favicon'] && $out['ok']) { $f = tk_get(preg_replace('#^(https?://[^/]+).*$#', '$1', (string) $out['final']) . '/favicon.ico', 65536, false); $out['favicon'] = ($f['code'] ?? 0) === 200; }
    $out['phone'] = (bool) preg_match('/href=["\']tel:/i', $html);
    $out['wa'] = (bool) preg_match('#(wa\.me/|api\.whatsapp\.com|whatsapp://)#i', $html);
    $out['noindex'] = (bool) preg_match('/<meta[^>]+name=["\']?robots["\']?[^>]+noindex/i', $html) || stripos((string) ($r['hdr']['x-robots-tag'] ?? ''), 'noindex') !== false;
    $out['domain'] = tk_reg_domain($host);
    $out['domainExpires'] = tk_domain_expiry($out['domain']);
    return $out;
}

/* ---------- link page stats (daily totals only: nothing about who the visitor is) ---------- */
const TK_SRC = ['qr', 'instagram', 'tiktok', 'facebook', 'whatsapp', 'google', 'direct', 'site'];
function tk_is_bot(): bool {
    $ua = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
    if ($ua === '') return true;
    return (bool) preg_match('/bot|crawl|spider|slurp|preview|facebookexternalhit|facebot|whatsapp\/|telegram|discord|twitterbot|linkedin|skypeuripreview|embedly|headless|lighthouse|curl|wget|python|okhttp|go-http|java\/|httpclient|scrapy|semrush|ahrefs|mj12/i', $ua);
}
function tk_src(): string {
    $s = strtolower((string) ($_GET['s'] ?? ''));
    if ($s !== '') return in_array($s, TK_SRC, true) ? $s : 'site';
    $ref = strtolower((string) parse_url((string) ($_SERVER['HTTP_REFERER'] ?? ''), PHP_URL_HOST));
    $me = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    if ($ref !== '' && $ref !== $me) {
        if (strpos($ref, 'instagram') !== false) return 'instagram';
        if (preg_match('/facebook|fb\.com|fb\.me|messenger/', $ref)) return 'facebook';
        if (strpos($ref, 'tiktok') !== false) return 'tiktok';
        if (preg_match('/whatsapp|wa\.me/', $ref)) return 'whatsapp';
        if (strpos($ref, 'google') !== false) return 'google';
        return 'site';
    }
    $ua = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
    if (stripos($ua, 'Instagram') !== false) return 'instagram';
    if (preg_match('/FBAN|FBAV|FB_IAB/', $ua)) return 'facebook';
    if (preg_match('/TikTok|musical_ly|BytedanceWebview|trill/i', $ua)) return 'tiktok';
    return 'direct';
}
function tk_count(int $uid, string $kind, string $k = '', string $src = ''): void {
    $day = date('Y-m-d');
    tk_db()->prepare('INSERT INTO tk_stats (uid, day, kind, k, src, n) VALUES (?,?,?,?,?,1) ON CONFLICT(uid, day, kind, k, src) DO UPDATE SET n = n + 1')->execute([$uid, $day, $kind, substr($k, 0, 20), substr($src, 0, 12)]);
    if (random_int(1, 500) === 1) tk_db()->prepare('DELETE FROM tk_stats WHERE day < ?')->execute([date('Y-m-d', strtotime('-400 days'))]);
}
function tk_stats(int $uid, int $days = 30): array {
    $from = date('Y-m-d', strtotime('-' . ($days - 1) . ' days'));
    $st = tk_db()->prepare('SELECT day, kind, k, src, n FROM tk_stats WHERE uid = ? AND day >= ?'); $st->execute([$uid, $from]);
    $byDay = []; $taps = []; $src = []; $hours = array_fill(0, 24, 0); $views = 0; $tapsN = 0;
    for ($i = $days - 1; $i >= 0; $i--) $byDay[date('Y-m-d', strtotime('-' . $i . ' days'))] = 0;
    foreach ($st->fetchAll() as $r) {
        $n = (int) $r['n'];
        if ($r['kind'] === 'view') { $views += $n; if (isset($byDay[$r['day']])) $byDay[$r['day']] += $n; $src[$r['src']] = ($src[$r['src']] ?? 0) + $n; }
        elseif ($r['kind'] === 'tap') { $tapsN += $n; $taps[$r['k']] = ($taps[$r['k']] ?? 0) + $n; }
        elseif ($r['kind'] === 'hour') { $h = (int) $r['k']; if ($h >= 0 && $h < 24) $hours[$h] += $n; }
    }
    arsort($taps); arsort($src);
    $week = 0; foreach (array_slice($byDay, -7, 7, true) as $n) $week += $n;
    return ['days' => $byDay, 'views' => $views, 'week' => $week, 'taps' => $taps, 'tapsN' => $tapsN, 'src' => $src, 'hours' => $hours];
}

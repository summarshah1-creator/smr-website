<?php
/* SMR Toolkit API. JSON in/out. Writes need the session's CSRF token in X-CSRF and a same-origin request. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
require dirname(__DIR__) . '/demo-lib/toolkit.php';
security_headers(false);

$a = (string) ($_GET['a'] ?? '');
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
$in = $post ? (json_decode((string) file_get_contents('php://input'), true) ?: []) : [];
$ipk = hash('sha256', client_ip() . 'tk');
$me = tk_session();

function tk_out_me(?array $u, ?string $csrf = null): void {
    $cfg = tk_cfg();
    $pub = ['linkBase' => TK_LINK_BASE, 'signups' => $cfg['signups'], 'names' => $cfg['names'], 'announce' => $cfg['announce']];
    if (!$u) json_out(['user' => null] + $pub);
    $b = tk_biz((int) $u['id']);
    json_out(['user' => ['name' => $u['name'], 'email' => $u['email'], 'tips' => (int) $u['tips'], 'since' => (int) $u['created']],
        'csrf' => $csrf ?? $u['csrf'], 'biz' => $b['data'], 'handle' => $b['handle'], 'live' => (int) $b['live'], 'views' => (int) $b['views'],
        'logo' => $b['logo'] ? '/toolkit/api.php?a=logo&u=' . $u['id'] . '&v=' . $b['logo'] : '',
        'logoAbs' => $b['logo'] ? 'https://' . ($_SERVER['HTTP_HOST'] ?? 'smrgraphics.co.uk') . '/toolkit/api.php?a=logo&u=' . $u['id'] . '&v=' . $b['logo'] : '', 'ai' => tk_ai_on() && $cfg['names'], 'down' => (int) ($b['down'] ?? 0) ? ['why' => (string) ($b['down_why'] ?? ''), 'at' => (int) ($b['down_at'] ?? 0)] : null] + $pub);
}
function tk_ai_on(): bool { try { require_once dirname(__DIR__) . '/demo-lib/ai.php'; return ai_key() !== '' && ai_spent() < ai_cap(); } catch (Throwable $e) { return false; } }
function need_me(?array $me): array {
    if (!$me) json_out(['error' => 'Please log in again.', 'login' => true], 401);
    if (!same_origin() || !hash_equals((string) $me['csrf'], (string) ($_SERVER['HTTP_X_CSRF'] ?? ''))) json_out(['error' => 'Please refresh the page and try again.'], 403);
    return $me;
}
function s(array $in, string $k, int $max): string { return mb_substr(trim((string) ($in[$k] ?? '')), 0, $max); }

if ($a !== 'logo') { try { tk_chat_mail_tick(); } catch (Throwable $e) {} }

switch ($a) {
case 'me':
    tk_out_me($me);

case 'signup':
    if (!$post || !same_origin()) json_out(['error' => 'Bad request.'], 400);
    if (!tk_cfg()['signups']) json_out(['error' => 'New accounts are paused for a little while. Please try again soon, or ask us a question in the chat.', 'closed' => true], 403);
    if (empty($in['terms'])) json_out(['error' => 'Please tick to agree to the terms of use and privacy notice.'], 400);
    if (too_many('tk-signup:' . $ipk, 6, 3600)) json_out(['error' => 'Too many new accounts from here. Try again in an hour.'], 429);
    $email = strtolower(s($in, 'email', 120)); $pass = (string) ($in['pass'] ?? ''); $name = s($in, 'name', 60); $biz = s($in, 'biz', 80);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) json_out(['error' => 'That email doesn\'t look right.'], 400);
    if (strlen($pass) < 8) json_out(['error' => 'Use at least 8 characters for your password.'], 400);
    if ($name === '' || $biz === '') json_out(['error' => 'Add your name and your business name.'], 400);
    $pdo = tk_db();
    $st = $pdo->prepare('SELECT id FROM tk_users WHERE email = ?'); $st->execute([$email]);
    if ($st->fetchColumn()) json_out(['error' => 'There\'s already an account with that email. Log in instead.', 'exists' => true], 400);
    note_fail('tk-signup:' . $ipk);
    $src = preg_replace('/[^a-z0-9_-]/i', '', s($in, 'src', 30));
    $pdo->prepare('INSERT INTO tk_users (email, pass, name, tips, src, created, last, terms_at) VALUES (?,?,?,?,?,?,?,?)')->execute([$email, password_hash($pass, PASSWORD_DEFAULT), $name, !empty($in['tips']) ? 1 : 0, $src, now(), now(), now()]);
    $uid = (int) $pdo->lastInsertId();
    $type = s($in, 'type', 30);
    $pdo->prepare('INSERT INTO tk_biz (uid, handle, data, updated) VALUES (?,?,?,?)')->execute([$uid, tk_handle_suggest($biz), json_encode(tk_clean(['biz' => $biz, 'type' => $type, 'email' => $email])), now()]);
    tk_ev($uid, 'signup', $src);
    $quiz = is_array($in['quiz'] ?? null) ? $in['quiz'] : null;
    tk_lead($name, $biz, $email, '', 'new sign-up', 'Joined the free SMR Toolkit' . ($type ? ' (' . $type . ')' : '') . ($src ? ', came from ' . $src : '') . '.'
        . ($quiz ? "\nCheck-up score: " . (int) ($quiz['score'] ?? 0) . '/100. Weakest: ' . mb_substr((string) ($quiz['weak'] ?? ''), 0, 200) : '')
        . (!empty($in['tips']) ? "\nHappy to get tips & offers." : ''));
    $csrf = tk_login($uid);
    $st = $pdo->prepare('SELECT u.*, ? AS csrf FROM tk_users u WHERE id = ?'); $st->execute([$csrf, $uid]);
    tk_out_me($st->fetch(), $csrf);

case 'login':
    if (!$post || !same_origin()) json_out(['error' => 'Bad request.'], 400);
    $email = strtolower(s($in, 'email', 120));
    if (too_many('tk-login:' . $ipk, 10, 900) || too_many('tk-login:' . $email, 8, 900)) json_out(['error' => 'Too many tries. Wait 15 minutes, or reset your password.'], 429);
    $st = tk_db()->prepare('SELECT * FROM tk_users WHERE email = ?'); $st->execute([$email]); $u = $st->fetch();
    if (!$u || !password_verify((string) ($in['pass'] ?? ''), $u['pass'])) { note_fail('tk-login:' . $ipk); note_fail('tk-login:' . $email); json_out(['error' => 'That email and password don\'t match.'], 400); }
    if ((int) $u['suspended']) json_out(['error' => 'This account is paused at the moment. Ask us a question in the chat and we\'ll sort it out with you.', 'suspended' => true], 403);
    $csrf = tk_login((int) $u['id']);
    tk_ev((int) $u['id'], 'login');
    $u['csrf'] = $csrf;
    tk_out_me($u, $csrf);

case 'logout':
    tk_logout(); json_out(['ok' => true]);

case 'forgot':   // emails a reset link (from the SMR mailbox) if the address has an account; same answer either way
    if (!$post || !same_origin()) json_out(['error' => 'Bad request.'], 400);
    if (too_many('tk-forgot:' . $ipk, 5, 3600)) json_out(['error' => 'Too many tries. Try again later.'], 429);
    note_fail('tk-forgot:' . $ipk);
    $email = strtolower(s($in, 'email', 120));
    $st = tk_db()->prepare('SELECT * FROM tk_users WHERE email = ?'); $st->execute([$email]); $u = $st->fetch();
    $sent = false;
    if ($u && !(int) $u['suspended']) {
        require_once dirname(__DIR__) . '/demo-lib/mail.php';
        if (mail_cfg()) $sent = tk_reset_link($u, true)['sent'];
    }
    json_out(['ok' => true, 'mail' => $sent || !$u]);

case 'reset':
    if (!$post || !same_origin()) json_out(['error' => 'Bad request.'], 400);
    $tok = (string) ($in['token'] ?? ''); $pass = (string) ($in['pass'] ?? '');
    if (strlen($pass) < 8) json_out(['error' => 'Use at least 8 characters.'], 400);
    $st = tk_db()->prepare('SELECT r.uid FROM tk_resets r JOIN tk_users u ON u.id = r.uid WHERE r.id = ? AND r.expires > ? AND u.suspended = 0'); $st->execute([hash('sha256', $tok), now()]); $uid = (int) $st->fetchColumn();
    if (!$uid) json_out(['error' => 'That reset link has run out. Ask for a new one.'], 400);
    $pdo = tk_db();
    $pdo->prepare('UPDATE tk_users SET pass = ? WHERE id = ?')->execute([password_hash($pass, PASSWORD_DEFAULT), $uid]);
    $pdo->prepare('DELETE FROM tk_resets WHERE uid = ?')->execute([$uid]);
    $pdo->prepare('DELETE FROM tk_sess WHERE uid = ?')->execute([$uid]);
    $csrf = tk_login($uid);
    $st = $pdo->prepare('SELECT * FROM tk_users WHERE id = ?'); $st->execute([$uid]); $u = $st->fetch(); $u['csrf'] = $csrf;
    tk_out_me($u, $csrf);

case 'save':   // the business profile (+ link page buttons)
    $me = need_me($me);
    $err = tk_page_check((array) ($in['biz'] ?? []));
    if ($err !== '') json_out(['error' => $err], 400);
    $d = tk_clean((array) ($in['biz'] ?? []));
    $pdo = tk_db(); tk_biz((int) $me['id']);
    $set = ['data = ?', 'updated = ?']; $vals = [json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), now()];
    if (array_key_exists('live', $in)) { $set[] = 'live = ?'; $vals[] = $in['live'] ? 1 : 0; }
    $vals[] = (int) $me['id'];
    $pdo->prepare('UPDATE tk_biz SET ' . implode(', ', $set) . ' WHERE uid = ?')->execute($vals);
    if (!empty($in['live'])) tk_ev((int) $me['id'], 'page_live');
    tk_out_me($me);

case 'handle':   // check (dry) or set the /@handle
    $me = need_me($me);
    $h = strtolower(s($in, 'h', 30));
    if (!preg_match('/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/', $h)) json_out(['ok' => false, 'why' => '3–30 letters, numbers or dashes, starting and ending with a letter or number.']);
    if (!tk_handle_ok($h)) json_out(['ok' => false, 'why' => 'That name isn\'t available. Try another.']);
    if (tk_handle_taken($h, (int) $me['id'])) json_out(['ok' => false, 'why' => 'Someone already has that one.']);
    if (!empty($in['set'])) { tk_biz((int) $me['id']); tk_db()->prepare('UPDATE tk_biz SET handle = ? WHERE uid = ?')->execute([$h, (int) $me['id']]); }
    json_out(['ok' => true, 'h' => $h]);

case 'logo_up':   // data URL from the browser (already squared + resized to ≤ 600 px there)
    $me = need_me($me);
    $u = (string) ($in['data'] ?? '');
    if ($u === '') { foreach (['webp', 'png', 'jpg'] as $e) @unlink(tk_dir() . '/' . $me['id'] . '.' . $e); tk_db()->prepare('UPDATE tk_biz SET logo = 0 WHERE uid = ?')->execute([(int) $me['id']]); tk_out_me($me); }
    if (!preg_match('#^data:image/(png|webp|jpeg);base64,([A-Za-z0-9+/=]+)$#', $u, $m)) json_out(['error' => 'Use a PNG, JPG or WebP picture.'], 400);
    $bin = base64_decode($m[2]);
    if (strlen($bin) > 600 * 1024) json_out(['error' => 'That picture is too big. Try a smaller one.'], 400);
    $info = @getimagesizefromstring($bin);
    if (!$info || $info[0] > 1200 || $info[1] > 1200) json_out(['error' => 'That doesn\'t look like a picture.'], 400);
    $ext = $m[1] === 'jpeg' ? 'jpg' : $m[1];
    foreach (['webp', 'png', 'jpg'] as $e) @unlink(tk_dir() . '/' . $me['id'] . '.' . $e);
    file_put_contents(tk_dir() . '/' . $me['id'] . '.' . $ext, $bin);
    tk_biz((int) $me['id']);
    tk_db()->prepare('UPDATE tk_biz SET logo = ? WHERE uid = ?')->execute([now(), (int) $me['id']]);
    tk_out_me($me);

case 'logo':   // public: the logo shown on a link page
    $uid = (int) ($_GET['u'] ?? 0);
    if (!$uid && preg_match('/^[a-z0-9-]{3,30}$/', (string) ($_GET['h'] ?? ''))) { $st = tk_db()->prepare('SELECT uid FROM tk_biz WHERE handle = ?'); $st->execute([$_GET['h']]); $uid = (int) $st->fetchColumn(); }
    $p = $uid ? tk_logo_path($uid) : null;
    if (!$p) { http_response_code(404); exit; }
    header('Content-Type: ' . mime_for($p)); header('Cache-Control: public, max-age=86400'); header('Content-Length: ' . filesize($p));
    readfile($p); exit;

case 'names':   // business name + slogan ideas (AI). Leads into the logo brief, never makes logos.
    $me = need_me($me);
    $tc = tk_cfg();
    if (!$tc['names']) json_out(['error' => 'The ideas tool is resting right now. Try again later, or ask us a question and we\'ll help.'], 503);
    if (too_many('tk-names:' . $me['id'], $tc['names_limit'], 86400) || too_many('tk-names:' . $ipk, 15, 86400)) json_out(['error' => 'That\'s today\'s ideas used up. Come back tomorrow, or message us and we\'ll help you choose.'], 429);
    $what = s($in, 'what', 200); $words = s($in, 'words', 120); $vibe = s($in, 'vibe', 40); $mode = ($in['mode'] ?? '') === 'slogans' ? 'slogans' : 'names'; $name = s($in, 'name', 80);
    if ($what === '') json_out(['error' => 'Say what the business does first.'], 400);
    require_once dirname(__DIR__) . '/demo-lib/ai.php';
    note_fail('tk-names:' . $me['id']); note_fail('tk-names:' . $ipk);
    $ask = $mode === 'names'
        ? "Suggest 10 business names for a UK small business.\nWhat it does: $what\nWords they like (optional): $words\nFeel: $vibe\n\nRules: short, easy to say and spell, memorable, no made-up gibberish, no existing big brand names, mix of styles. British English. For each give a one-line reason (max 12 words)."
        : "Write 8 short slogans (taglines) for a UK small business.\nBusiness name: $name\nWhat it does: $what\nFeel: $vibe\n\nRules: max 7 words each, plain and confident, British English, no clichés like 'unleash' or 'elevate', no emojis. For each give a one-line reason (max 12 words).";
    try {
        $raw = ai_call([['type' => 'text', 'text' => $ask . "\n\nAnswer with JSON only: {\"items\":[{\"t\":\"...\",\"why\":\"...\"}]}"]], 2000, 'You help small businesses in Luton and across the UK. You are practical and concise.');
    } catch (Throwable $e) { json_out(['error' => 'The ideas tool is resting right now. Try again later, or message us and we\'ll help.'], 503); }
    $items = [];
    $list = [];
    if (preg_match('/\{.*\}/s', $raw, $m) && ($j = json_decode($m[0], true))) $list = (array) ($j['items'] ?? []);
    if (!$list && preg_match_all('/\{\s*"t"\s*:\s*"((?:[^"\\\\]|\\\\.)*)"\s*(?:,\s*"why"\s*:\s*"((?:[^"\\\\]|\\\\.)*)")?/s', $raw, $mm, PREG_SET_ORDER))   // cut-off answer: keep the complete items
        foreach ($mm as $x) $list[] = ['t' => json_decode('"' . $x[1] . '"'), 'why' => isset($x[2]) ? json_decode('"' . $x[2] . '"') : ''];
    foreach (array_slice($list, 0, 12) as $it) {
        $t = mb_substr(trim((string) ($it['t'] ?? '')), 0, 60); if ($t !== '') $items[] = ['t' => $t, 'why' => mb_substr(trim((string) ($it['why'] ?? '')), 0, 120)];
    }
    if (!$items) json_out(['error' => 'No ideas came back that time. Try again in a moment.', 'empty' => true], 502);
    tk_ev((int) $me['id'], $mode);
    json_out(['items' => $items]);

case 'brief':   // logo / design brief → SMR Admin lead (the page also opens WhatsApp with it)
    $me = need_me($me);
    if (too_many('tk-brief:' . $me['id'], 6, 86400)) json_out(['ok' => true]);
    note_fail('tk-brief:' . $me['id']);
    $kind = s($in, 'kind', 40) ?: 'logo';
    $text = s($in, 'text', 1500);
    $b = tk_biz((int) $me['id'])['data'];
    tk_lead((string) $me['name'], (string) ($b['biz'] ?? ''), (string) $me['email'], s($in, 'phone', 20) ?: (string) (($b['wa'] ?? '') ?: ($b['phone'] ?? '')), $kind . ' brief', $text);
    tk_ev((int) $me['id'], 'brief', $kind);
    json_out(['ok' => true]);

case 'domain':   // RDAP lookups: free / taken / unknown for a name across UK + common endings
    if (too_many('tk-dom:' . $ipk, 40, 3600)) json_out(['error' => 'Too many checks. Try again in a bit.'], 429);
    note_fail('tk-dom:' . $ipk);
    $n = strtolower(preg_replace('/[^a-z0-9-]/i', '', preg_replace('/\.[a-z.]+$/i', '', (string) ($_GET['n'] ?? ''))));
    $n = trim($n, '-');
    if (strlen($n) < 2 || strlen($n) > 50) json_out(['error' => 'Type a name, e.g. goldencrustbakery'], 400);
    $ends = ['co.uk' => 'https://rdap.nominet.uk/uk/domain/', 'uk' => 'https://rdap.nominet.uk/uk/domain/', 'com' => 'https://rdap.verisign.com/com/v1/domain/', 'org.uk' => 'https://rdap.nominet.uk/uk/domain/', 'co' => 'https://rdap.org/domain/', 'shop' => 'https://rdap.org/domain/'];
    $mh = curl_multi_init(); $hs = [];
    foreach ($ends as $e => $base) {
        $c = curl_init($base . $n . '.' . $e);
        curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 3, CURLOPT_NOBODY => false, CURLOPT_HTTPHEADER => ['Accept: application/rdap+json'], CURLOPT_USERAGENT => 'SMR-Toolkit/1.0']);
        curl_multi_add_handle($mh, $c); $hs[$e] = $c;
    }
    do { $r = curl_multi_exec($mh, $run); if ($run) curl_multi_select($mh, 1); } while ($run && $r === CURLM_OK);
    $out = [];
    foreach ($hs as $e => $c) {
        $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE);
        $out[] = ['d' => $n . '.' . $e, 's' => $code === 404 ? 'free' : ($code === 200 ? 'taken' : 'unknown')];
        curl_multi_remove_handle($mh, $c); curl_close($c);
    }
    curl_multi_close($mh);
    tk_ev($me ? (int) $me['id'] : 0, 'domain');
    json_out(['n' => $n, 'list' => $out]);

case 'store':   // everything this account has saved (menu, QR designs, ideas, brief draft)
    if (!$me) json_out(['error' => 'Please log in again.', 'login' => true], 401);
    json_out(['store' => (object) tk_store_all((int) $me['id'])]);

case 'store_put':   // {k, v, rev}: rev = the revision this copy was based on (0 = new)
    $me = need_me($me);
    if (too_many('tk-store:' . $me['id'], 600, 3600)) json_out(['error' => 'Saving too often. Try again in a minute.'], 429);
    note_fail('tk-store:' . $me['id']);
    $k = (string) ($in['k'] ?? '');
    if (!in_array($k, TK_STORE_KEYS, true)) json_out(['error' => 'Unknown item.'], 400);
    $enc = json_encode($in['v'] ?? null, JSON_UNESCAPED_UNICODE);
    if ($enc === false || strlen($enc) > 120000) json_out(['error' => 'That\'s too much to save in one go.'], 400);
    $r = tk_store_put((int) $me['id'], $k, $in['v'] ?? null, (int) ($in['rev'] ?? 0));
    if (!$r['ok']) json_out(['error' => 'A newer copy was saved somewhere else.', 'conflict' => true, 'cur' => $r['cur']], 409);
    json_out($r);

case 'stats':   // your own link page numbers, last 30 days (read only)
    if (!$me) json_out(['error' => 'Please log in again.', 'login' => true], 401);
    json_out(tk_stats((int) $me['id'], 30));

case 'webcheck':   // one look at a website: works, https, SSL + domain expiry, speed, size, mobile tags, title/description, favicon, contact links, noindex
    if (too_many('tk-wc:' . $ipk, 20, 3600)) json_out(['error' => 'That\'s a lot of checks. Try again in an hour.'], 429);
    $raw = trim((string) ($_GET['u'] ?? ''));
    if ($raw === '' || strlen($raw) > 300) json_out(['error' => 'Type your website address.'], 400);
    if (!preg_match('#^https?://#i', $raw)) $raw = 'https://' . $raw;
    $host = strtolower((string) parse_url($raw, PHP_URL_HOST));
    if (!preg_match('/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/', $host)) json_out(['error' => 'That doesn\'t look like a website address.'], 400);
    if (too_many('tk-wcu:' . md5($host), 3, 60)) json_out(['error' => 'That site has been checked a few times in the last minute. Try again in a minute.'], 429);
    note_fail('tk-wc:' . $ipk); note_fail('tk-wcu:' . md5($host));
    $r = tk_webcheck($raw);
    $r['asked'] = $raw; $r['path'] = (string) (parse_url($raw, PHP_URL_PATH) ?? ''); $r['at'] = now();
    tk_ev($me ? (int) $me['id'] : 0, 'webcheck');
    json_out($r);

case 'ev':   // light usage counts (tool opens, downloads, quiz)
    if (!$post || !same_origin()) json_out(['ok' => true]);
    if (too_many('tk-ev:' . $ipk, 300, 3600)) json_out(['ok' => true]);
    note_fail('tk-ev:' . $ipk);
    $ev = preg_replace('/[^a-z0-9_]/', '', strtolower(s($in, 'ev', 30)));
    if ($ev !== '') tk_ev($me ? (int) $me['id'] : 0, $ev, s($in, 'val', 200));
    json_out(['ok' => true]);

case 'account':   // name, tips, password
    $me = need_me($me); $pdo = tk_db();
    if (isset($in['name'])) { $n = s($in, 'name', 60); if ($n === '') json_out(['error' => 'Add your name.'], 400); $pdo->prepare('UPDATE tk_users SET name = ? WHERE id = ?')->execute([$n, (int) $me['id']]); $me['name'] = $n; }
    if (isset($in['tips'])) { $pdo->prepare('UPDATE tk_users SET tips = ? WHERE id = ?')->execute([$in['tips'] ? 1 : 0, (int) $me['id']]); $me['tips'] = $in['tips'] ? 1 : 0; }
    if (isset($in['newpass'])) {
        if (!password_verify((string) ($in['pass'] ?? ''), $me['pass'])) json_out(['error' => 'Your current password isn\'t right.'], 400);
        if (strlen((string) $in['newpass']) < 8) json_out(['error' => 'Use at least 8 characters for the new one.'], 400);
        $pdo->prepare('UPDATE tk_users SET pass = ? WHERE id = ?')->execute([password_hash((string) $in['newpass'], PASSWORD_DEFAULT), (int) $me['id']]);
    }
    tk_out_me($me);

case 'chat_poll':   // this person's chat thread (account or this device); open=1 marks SMR's replies as read
    $c = tk_chat_find($me, false);
    if (!$c) json_out(['has' => false, 'unread' => 0]);
    $since = max(0, (int) ($_GET['since'] ?? 0));
    if (!empty($_GET['open']) && (int) $c['unread_user']) { tk_db()->prepare('UPDATE tk_chats SET unread_user = 0 WHERE id = ?')->execute([(int) $c['id']]); $c['unread_user'] = 0; }
    json_out(['has' => true, 'status' => $c['status'], 'name' => $c['name'], 'contact' => $c['contact'], 'unread' => (int) $c['unread_user'], 'msgs' => tk_chat_msgs((int) $c['id'], $since)]);

case 'chat_send':   // {text, name?, contact?, page?, topic?} → message to SMR (a new chat also makes a lead + an automatic friendly reply)
    if (!$post || !same_origin()) json_out(['error' => 'Bad request.'], 400);
    if ($me) need_me($me);
    $vk = $me ? 'u' . $me['id'] : 'v' . tk_vid(false) . $ipk;
    if (too_many('tk-chat:' . $vk, 20, 600) || too_many('tk-chat:' . $ipk, 40, 600)) json_out(['error' => 'That\'s a lot of messages in a short time. Give it a few minutes and try again.'], 429);
    $text = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', (string) ($in['text'] ?? '')));
    if ($text === '') json_out(['error' => 'Type your message first.'], 400);
    if (mb_strlen($text) > 2000) json_out(['error' => 'That\'s a long one. Keep it under 2,000 characters, or send it in two parts.'], 400);
    $topic = preg_replace('/[^a-z ]/', '', strtolower(s($in, 'topic', 30)));
    $pdo = tk_db();
    $c = tk_chat_find($me, true);
    $new = !$c;
    $name = $me ? (string) $me['name'] : s($in, 'name', 60);
    $contact = s($in, 'contact', 120);
    if ($new) {
        if ($name === '') json_out(['error' => 'Add your first name so we know who we\'re talking to.', 'need' => 'name'], 400);
        if (too_many('tk-chatnew:' . $ipk, 5, 3600)) json_out(['error' => 'Too many new chats from here. Try again later.'], 429);
        note_fail('tk-chatnew:' . $ipk);
        $pdo->prepare("INSERT INTO tk_chats (uid, vid, name, contact, status, created, last, src_page) VALUES (?,?,?,?, 'open', ?, ?, ?)")
            ->execute([$me ? (int) $me['id'] : 0, tk_vid(true), $name, $contact, now(), now(), s($in, 'page', 60)]);
        $c = tk_chat_find($me, false);
    } elseif ($contact !== '' && $contact !== $c['contact']) $pdo->prepare('UPDATE tk_chats SET contact = ? WHERE id = ?')->execute([$contact, (int) $c['id']]);
    note_fail('tk-chat:' . $vk); note_fail('tk-chat:' . $ipk);
    $cid = (int) $c['id'];
    tk_chat_add($cid, 'u', $text);
    $biz = $me ? (string) (tk_biz((int) $me['id'])['data']['biz'] ?? '') : '';
    $email = $me ? (string) $me['email'] : (filter_var($contact, FILTER_VALIDATE_EMAIL) ? strtolower($contact) : '');
    $phone = !$email && preg_match('/^[\d\s+()-]{10,20}$/', $contact) ? $contact : '';
    if ($new || ($topic !== '' && $topic !== 'chat')) {   // a lead for every new chat, and for every brief sent through it
        $lid = tk_lead($name, $biz, $email, $phone, $topic !== '' && $topic !== 'chat' ? $topic : 'chat', mb_substr($text, 0, 1500), 'SMR Toolkit chat', false, 'Reply in SMR Admin → Chats');
        if ($lid) $pdo->prepare('UPDATE tk_chats SET lead_id = ? WHERE id = ?')->execute([$lid, $cid]);
    }
    if ($topic !== '') tk_ev($me ? (int) $me['id'] : 0, $topic === 'chat' ? 'chat' : $topic, '');
    if ($new) {
        $first = trim(explode(' ', $name)[0]);
        $how = $email !== '' ? ' and we\'ll email you at ' . $email . ' too' : ($phone !== '' ? ', or we may message you on WhatsApp' : '');
        tk_chat_add($cid, 'auto', 'Thanks ' . $first . '! You\'re through to SMR Digital. We usually reply within a few hours. Our reply will show up right here' . $how . '. If you close this, just open the chat again later.');
    }
    if ((int) $c['last_push'] < now() - 120) {
        $pdo->prepare('UPDATE tk_chats SET last_push = ? WHERE id = ?')->execute([now(), $cid]);
        try { require_once dirname(__DIR__) . '/demo-lib/push.php'; push_all('Toolkit chat · ' . ($biz !== '' ? $biz . ' · ' : '') . $name, mb_substr($text, 0, 140), '/demo-admin/#chats', 'tkchat-' . $cid); } catch (Throwable $e) {}
    }
    $c = tk_chat_find($me, false);
    if (!empty($in['open']) && $c) { $pdo->prepare('UPDATE tk_chats SET unread_user = 0 WHERE id = ?')->execute([$cid]); $c['unread_user'] = 0; }
    json_out(['has' => true, 'status' => $c['status'], 'name' => $c['name'], 'contact' => $c['contact'], 'unread' => (int) $c['unread_user'], 'msgs' => tk_chat_msgs($cid, max(0, (int) ($in['since'] ?? 0)))]);

case 'delete':   // the account and everything in it, gone
    $me = need_me($me);
    if (!password_verify((string) ($in['pass'] ?? ''), $me['pass'])) json_out(['error' => 'That password isn\'t right.'], 400);
    tk_delete_user((int) $me['id']);
    set_cookie(TK_COOKIE, '', 1, '/', 'Lax');
    json_out(['ok' => true]);
}
json_out(['error' => 'Unknown action'], 400);

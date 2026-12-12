<?php
/* SMR Toolkit → Send for signature (owner 12 Dec): e-signatures like Dropbox Sign / Jotform Sign, on our own server.
   A toolkit account uploads a PDF, adds signers, places fields (signature, initials, name, date, text, tick box) and sends.
   Each signer gets a private link (/sign/<token> → /toolkit/#sign=<token>), confirms a 6-digit code sent to their email
   (when an email is given and the SMR mailbox is set up), agrees to sign electronically, fills their fields and signs.
   Every step goes in an audit trail (time, IP, device). When everyone has signed, the completing browser stamps the
   fields into the PDF with pdf-lib and adds an audit certificate page; the server keeps the original, the signed copy,
   both SHA-256 fingerprints and the trail, and emails everyone the signed copy.
   Tables: tk_es_docs, tk_es_people, tk_es_events. Files: private_dir()/toolkit/esign/<doc id>/orig.pdf, signed.pdf. */
if (!defined('SMR_DEMO')) { http_response_code(404); exit; }
require_once __DIR__ . '/toolkit.php';

const ES_MONTHLY = 10;          // free documents sent per account per calendar month
const ES_MAX_BYTES = 10485760;  // 10 MB PDF
const ES_MAX_PAGES = 60;
const ES_MAX_PEOPLE = 10;
const ES_MAX_FIELDS = 200;
const ES_LINK_DAYS = 30;        // signing links work for 30 days from sending
const ES_TYPES = ['sig', 'init', 'name', 'date', 'text', 'check'];

function es_db(): PDO {
    static $ok = false; $pdo = tk_db();
    if (!$ok) {
        $pdo->exec("CREATE TABLE IF NOT EXISTS tk_es_docs (id INTEGER PRIMARY KEY, uid INTEGER NOT NULL, title TEXT DEFAULT '', msg TEXT DEFAULT '', fname TEXT DEFAULT '', pages INTEGER DEFAULT 0, bytes INTEGER DEFAULT 0, status TEXT DEFAULT 'draft', ordered INTEGER DEFAULT 0, code INTEGER DEFAULT 1, fields TEXT DEFAULT '[]', hash_orig TEXT DEFAULT '', hash_final TEXT DEFAULT '', created INTEGER, sent_at INTEGER DEFAULT 0, done_at INTEGER DEFAULT 0, expires INTEGER DEFAULT 0, void_why TEXT DEFAULT '', updated INTEGER)");
        $pdo->exec("CREATE INDEX IF NOT EXISTS tk_es_docs_uid ON tk_es_docs(uid, id)");
        $pdo->exec("CREATE TABLE IF NOT EXISTS tk_es_people (id INTEGER PRIMARY KEY, doc_id INTEGER NOT NULL, idx INTEGER NOT NULL, name TEXT DEFAULT '', email TEXT DEFAULT '', phone TEXT DEFAULT '', token TEXT UNIQUE, status TEXT DEFAULT 'waiting', viewed_at INTEGER DEFAULT 0, verified_at INTEGER DEFAULT 0, signed_at INTEGER DEFAULT 0, consent_at INTEGER DEFAULT 0, ip TEXT DEFAULT '', ua TEXT DEFAULT '', vals TEXT DEFAULT '{}', code_hash TEXT DEFAULT '', code_exp INTEGER DEFAULT 0, code_tries INTEGER DEFAULT 0, decline_why TEXT DEFAULT '', mailed_at INTEGER DEFAULT 0, reminded_at INTEGER DEFAULT 0)");
        $pdo->exec("CREATE INDEX IF NOT EXISTS tk_es_people_doc ON tk_es_people(doc_id, idx)");
        $pdo->exec("CREATE TABLE IF NOT EXISTS tk_es_events (id INTEGER PRIMARY KEY, doc_id INTEGER NOT NULL, at INTEGER, who TEXT DEFAULT '', ev TEXT DEFAULT '', detail TEXT DEFAULT '', ip TEXT DEFAULT '', ua TEXT DEFAULT '')");
        $pdo->exec("CREATE INDEX IF NOT EXISTS tk_es_events_doc ON tk_es_events(doc_id, id)");
        $ok = true;
    }
    return $pdo;
}
function es_dir(int $id): string { $d = tk_dir() . '/esign/' . $id; if (!is_dir($d)) @mkdir($d, 0750, true); return $d; }
function es_ua(): string { return mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 300); }
function es_ev(int $doc, string $who, string $ev, string $detail = ''): void {
    es_db()->prepare('INSERT INTO tk_es_events (doc_id, at, who, ev, detail, ip, ua) VALUES (?,?,?,?,?,?,?)')
        ->execute([$doc, now(), mb_substr($who, 0, 120), $ev, mb_substr($detail, 0, 500), client_ip(), es_ua()]);
}
function es_doc(int $id, int $uid = 0): ?array {
    $st = es_db()->prepare('SELECT * FROM tk_es_docs WHERE id = ?' . ($uid ? ' AND uid = ' . $uid : '')); $st->execute([$id]);
    $d = $st->fetch(); return $d ?: null;
}
function es_people(int $doc): array {
    $st = es_db()->prepare('SELECT * FROM tk_es_people WHERE doc_id = ? ORDER BY idx'); $st->execute([$doc]); return $st->fetchAll();
}
function es_by_token(string $tok): ?array {
    if (!preg_match('/^[A-Za-z0-9_-]{24,64}$/', $tok)) return null;
    $st = es_db()->prepare('SELECT * FROM tk_es_people WHERE token = ?'); $st->execute([$tok]); $p = $st->fetch();
    return $p ?: null;
}
function es_used(int $uid): int {
    $st = es_db()->prepare('SELECT COUNT(*) FROM tk_es_docs WHERE uid = ? AND sent_at >= ?');
    $st->execute([$uid, (int) strtotime(date('Y-m-01 00:00:00'))]); return (int) $st->fetchColumn();
}
function es_host(): string { $h = (string) ($_SERVER['HTTP_HOST'] ?? 'smrgraphics.co.uk'); return preg_match('/^[a-z0-9.-]+(:\d+)?$/i', $h) ? $h : 'smrgraphics.co.uk'; }
function es_link(string $tok): string { return 'https://' . es_host() . '/sign/' . $tok; }
function es_when(int $t): string { return $t ? date('j M Y, H:i', $t) . ' (UK time)' : ''; }
function es_fields_clean($in, int $people, int $pages): array {
    $out = []; if (!is_array($in)) return $out;
    foreach (array_slice($in, 0, ES_MAX_FIELDS) as $f) {
        if (!is_array($f)) continue;
        $t = (string) ($f['t'] ?? ''); if (!in_array($t, ES_TYPES, true)) continue;
        $p = (int) ($f['p'] ?? -1); $who = (int) ($f['who'] ?? -1);
        if ($p < 0 || $p >= max(1, $pages) || $who < 0 || $who >= max(1, $people)) continue;
        $n = function ($v, $lo, $hi) { $v = (float) $v; return max($lo, min($hi, round($v, 5))); };
        $x = $n($f['x'] ?? 0, 0, 1); $y = $n($f['y'] ?? 0, 0, 1); $w = $n($f['w'] ?? .1, .005, 1); $h = $n($f['h'] ?? .03, .005, 1);
        $out[] = ['id' => preg_replace('/[^a-z0-9]/i', '', substr((string) ($f['id'] ?? ''), 0, 12)) ?: bin2hex(random_bytes(4)),
            't' => $t, 'p' => $p, 'who' => $who, 'x' => $x, 'y' => $y, 'w' => min($w, 1 - $x), 'h' => min($h, 1 - $y),
            'req' => $t === 'check' ? !empty($f['req']) : ($t === 'text' ? !isset($f['req']) || !empty($f['req']) : true),
            'label' => mb_substr(trim((string) ($f['label'] ?? '')), 0, 60)];
    }
    return $out;
}
/* what the account owner sees */
function es_owner_row(array $d, bool $full = false): array {
    $pp = es_people((int) $d['id']);
    $r = ['id' => (int) $d['id'], 'title' => $d['title'], 'status' => $d['status'], 'created' => (int) $d['created'], 'sent' => (int) $d['sent_at'], 'done' => (int) $d['done_at'],
        'expires' => (int) $d['expires'], 'pages' => (int) $d['pages'], 'fname' => $d['fname'], 'signed' => $d['hash_final'] !== '',
        'people' => array_map(function ($p) use ($full) {
            $o = ['id' => (int) $p['id'], 'idx' => (int) $p['idx'], 'name' => $p['name'], 'status' => $p['status'], 'signed' => (int) $p['signed_at'], 'viewed' => (int) $p['viewed_at']];
            if ($full) $o += ['email' => $p['email'], 'phone' => $p['phone'], 'link' => $p['token'] ? es_link($p['token']) : '', 'why' => $p['decline_why'], 'mailed' => (int) $p['mailed_at'], 'reminded' => (int) $p['reminded_at'], 'verified' => (int) $p['verified_at']];
            return $o;
        }, $pp)];
    if ($full) {
        $r += ['msg' => $d['msg'], 'ordered' => (int) $d['ordered'], 'code' => (int) $d['code'], 'fields' => json_decode($d['fields'], true) ?: [],
            'hashOrig' => $d['hash_orig'], 'hashFinal' => $d['hash_final'], 'voidWhy' => $d['void_why'], 'events' => es_events((int) $d['id'])];
    }
    return $r;
}
function es_events(int $doc): array {
    $st = es_db()->prepare('SELECT at, who, ev, detail, ip, ua FROM tk_es_events WHERE doc_id = ? ORDER BY id'); $st->execute([$doc]);
    return array_map(function ($e) { return ['at' => (int) $e['at'], 'who' => $e['who'], 'ev' => $e['ev'], 'detail' => $e['detail'], 'ip' => $e['ip'], 'ua' => es_ua_short($e['ua'])]; }, $st->fetchAll());
}
function es_ua_short(string $ua): string {
    if ($ua === '') return '';
    $os = preg_match('/iPhone|iPad/', $ua) ? 'iPhone/iPad' : (preg_match('/Android/', $ua) ? 'Android' : (preg_match('/Windows/', $ua) ? 'Windows' : (preg_match('/Mac OS X|Macintosh/', $ua) ? 'Mac' : (preg_match('/Linux/', $ua) ? 'Linux' : 'Other'))));
    $br = preg_match('/Edg\//', $ua) ? 'Edge' : (preg_match('/SamsungBrowser/', $ua) ? 'Samsung Internet' : (preg_match('/CriOS|Chrome\//', $ua) ? 'Chrome' : (preg_match('/FxiOS|Firefox\//', $ua) ? 'Firefox' : (preg_match('/Safari\//', $ua) ? 'Safari' : 'Browser'))));
    return $br . ' on ' . $os;
}
function es_owner_name(int $uid): array {
    $st = tk_db()->prepare('SELECT name, email FROM tk_users WHERE id = ?'); $st->execute([$uid]); $u = $st->fetch() ?: ['name' => '', 'email' => ''];
    $b = tk_biz($uid); $biz = (string) (($b['data']['biz'] ?? '') ?: '');
    return ['name' => (string) $u['name'], 'email' => (string) $u['email'], 'biz' => $biz, 'from' => $biz !== '' ? $biz : (string) $u['name']];
}

/* ---------- email (from the SMR mailbox; the sender's own address goes in Reply-To wording, never as From) ---------- */
function es_mail_on(): bool { require_once __DIR__ . '/mail.php'; return (bool) mail_cfg(); }
function es_mail(string $to, string $subject, string $text, array $atts = []): bool {
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) return false;
    require_once __DIR__ . '/mail.php';
    $cfg = mail_cfg(); if (!$cfg) return false;
    try { $cfg['name'] = 'SMR Toolkit'; [$msg] = mail_build($cfg, [$to], [], $subject, $text, '', '', '', $atts); smtp_send($cfg, [$to], $msg); return true; }
    catch (Throwable $e) { return false; }
}
function es_invite(array $d, array $p, bool $reminder = false): bool {
    if ($p['email'] === '') return false;
    $o = es_owner_name((int) $d['uid']);
    $text = 'Hi ' . $p['name'] . ",\n\n" . $o['from'] . ($reminder ? ' is reminding you to sign' : ' has sent you a document to sign') . ":\n\n" . $d['title'] . "\n"
        . ($d['msg'] !== '' ? "\nTheir message:\n\"" . $d['msg'] . "\"\n" : '')
        . "\nOpen it and sign here (the link is just for you, so please don't forward it):\n" . es_link($p['token']) . "\n\n"
        . 'The link works until ' . date('j F Y', (int) $d['expires']) . ". It takes about a minute. You can read the whole document before you sign, or decline if something isn't right.\n\n"
        . 'Questions about the document? Reply to ' . $o['from'] . ($o['email'] ? ' at ' . $o['email'] : '') . " directly.\n\n"
        . "Sent with SMR Toolkit, free e-signatures by SMR Digital.\nhttps://smrgraphics.co.uk/toolkit/";
    $ok = es_mail($p['email'], ($reminder ? 'Reminder: please sign ' : 'Please sign: ') . $d['title'], $text);
    if ($ok) es_db()->prepare('UPDATE tk_es_people SET ' . ($reminder ? 'reminded_at' : 'mailed_at') . ' = ? WHERE id = ?')->execute([now(), (int) $p['id']]);
    es_ev((int) $d['id'], $p['name'], $reminder ? 'reminded' : 'emailed', $ok ? 'Email sent to ' . $p['email'] : 'Email could not be sent to ' . $p['email']);
    return $ok;
}
/* who can sign now: everyone (any order) or the first one not signed yet (in order) */
function es_can_sign(array $d, array $p, array $all): bool {
    if (!(int) $d['ordered']) return true;
    foreach ($all as $q) { if ((int) $q['idx'] < (int) $p['idx'] && $q['status'] !== 'signed') return false; }
    return true;
}
function es_next_up(array $d): void {   // in-order signing: email the next one
    if (!(int) $d['ordered']) return;
    foreach (es_people((int) $d['id']) as $q) {
        if ($q['status'] === 'signed') continue;
        if ($q['status'] === 'waiting') { es_db()->prepare("UPDATE tk_es_people SET status = 'sent' WHERE id = ?")->execute([(int) $q['id']]); $q['status'] = 'sent'; es_invite($d, $q); }
        return;
    }
}
function es_done_mail(array $d): void {
    $file = es_dir((int) $d['id']) . '/signed.pdf';
    $pdf = is_file($file) ? (string) file_get_contents($file) : '';
    $att = $pdf !== '' && strlen($pdf) < 9000000 ? [['name' => preg_replace('/[^A-Za-z0-9 ._-]/', '', $d['title'] ?: 'document') . ' (signed).pdf', 'type' => 'application/pdf', 'data' => $pdf]] : [];
    $o = es_owner_name((int) $d['uid']);
    $people = es_people((int) $d['id']);
    $names = implode(', ', array_map(function ($p) { return $p['name']; }, $people));
    foreach ($people as $p) {
        if ($p['email'] === '') continue;
        es_mail($p['email'], 'Signed by everyone: ' . $d['title'], 'Hi ' . $p['name'] . ",\n\n\"" . $d['title'] . "\" has now been signed by everyone (" . $names . ").\n\n"
            . ($att ? "Your signed copy is attached. It includes an audit certificate on the last page.\n\n" : '')
            . "Download it again any time from your link:\n" . es_link($p['token']) . "\n\nDocument fingerprint (SHA-256): " . $d['hash_final'] . "\n\nSent with SMR Toolkit, free e-signatures by SMR Digital.", $att);
    }
    if ($o['email'] !== '') es_mail($o['email'], 'Signed by everyone: ' . $d['title'], 'Hi ' . $o['name'] . ",\n\nGood news: \"" . $d['title'] . "\" has been signed by everyone (" . $names . ").\n\n"
        . ($att ? "The signed copy is attached, with the audit certificate on the last page.\n\n" : '') . "See it in your toolkit:\nhttps://" . es_host() . "/toolkit/#tool=esign?d=" . (int) $d['id'] . "\n\nSMR Toolkit", $att);
}
function es_owner_note(array $d, string $subject, string $text): void {
    $o = es_owner_name((int) $d['uid']);
    if ($o['email'] !== '') es_mail($o['email'], $subject, 'Hi ' . $o['name'] . ",\n\n" . $text . "\n\nOpen it in your toolkit:\nhttps://" . es_host() . "/toolkit/#tool=esign?d=" . (int) $d['id'] . "\n\nSMR Toolkit");
}
/* everything the browser needs to stamp the signed copy and its certificate */
function es_pieces(array $d): array {
    $o = es_owner_name((int) $d['uid']);
    $pp = es_people((int) $d['id']);
    return ['title' => $d['title'], 'id' => (int) $d['id'], 'fields' => json_decode($d['fields'], true) ?: [], 'hashOrig' => $d['hash_orig'], 'pages' => (int) $d['pages'],
        'sender' => ['name' => $o['name'], 'biz' => $o['biz'], 'email' => $o['email']], 'sent' => es_when((int) $d['sent_at']), 'done' => es_when((int) $d['done_at']),
        'people' => array_map(function ($p) {
            return ['idx' => (int) $p['idx'], 'name' => $p['name'], 'email' => $p['email'], 'phone' => $p['phone'], 'vals' => json_decode($p['vals'], true) ?: [],
                'signed' => es_when((int) $p['signed_at']), 'signedDate' => $p['signed_at'] ? date('d/m/Y', (int) $p['signed_at']) : '', 'viewed' => es_when((int) $p['viewed_at']),
                'verified' => $p['verified_at'] ? 'Email code confirmed ' . es_when((int) $p['verified_at']) : 'Signed from their private link', 'consent' => es_when((int) $p['consent_at']),
                'ip' => $p['ip'], 'device' => es_ua_short($p['ua'])];
        }, $pp),
        'events' => array_map(function ($e) { return ['when' => es_when($e['at']), 'who' => $e['who'], 'what' => es_ev_text($e['ev'], $e['detail']), 'ip' => $e['ip']]; }, es_events((int) $d['id']))];
}
function es_ev_text(string $ev, string $detail): string {
    $m = ['created' => 'Document uploaded', 'sent' => 'Sent for signature', 'emailed' => 'Signing link emailed', 'reminded' => 'Reminder sent', 'opened' => 'Opened the document',
        'code' => 'Email code sent', 'verified' => 'Email code confirmed', 'consent' => 'Agreed to sign electronically', 'signed' => 'Signed', 'declined' => 'Declined to sign',
        'completed' => 'Signed by everyone', 'sealed' => 'Signed copy and certificate made', 'void' => 'Cancelled by the sender', 'mailed_done' => 'Signed copies emailed'];
    $t = $m[$ev] ?? $ev;
    return $detail !== '' ? $t . ': ' . $detail : $t;
}
function es_delete(int $id): void {
    $dir = tk_dir() . '/esign/' . $id;
    foreach (glob($dir . '/*') ?: [] as $f) @unlink($f);
    @rmdir($dir);
    $pdo = es_db();
    $pdo->prepare('DELETE FROM tk_es_events WHERE doc_id = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM tk_es_people WHERE doc_id = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM tk_es_docs WHERE id = ?')->execute([$id]);
}
/* drafts never sent are tidied after 30 days */
function es_sweep(): void {
    if ((int) tk_kv('es_sweep') > now() - 86400) return;
    tk_kv('es_sweep', (string) now());
    $st = es_db()->prepare("SELECT id FROM tk_es_docs WHERE status = 'draft' AND updated < ?"); $st->execute([now() - 30 * 86400]);
    foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $id) es_delete((int) $id);
}

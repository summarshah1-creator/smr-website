<?php
/* TutorBook demo at smrgraphics.co.uk/tutorbook only (not part of the TutorBook site files).
   Lends the live chat the AI key that is already saved, encrypted, in SMR Admin, and counts the chat's
   spending against SMR's own monthly AI limit. No key or secret is written in this file or in the repo:
   the key is read at run time from SMR's private database and decrypted with SMR's private mail.key. */
if (!defined('TB_API')) { http_response_code(404); exit; }

function tb_bridge_smr_root(): string { return dirname(__DIR__, 2); }   // public_html (this file is public_html/tutorbook/api/)
function tb_bridge_smr_private(): string {
    static $d = null; if ($d !== null) return $d;
    $root = tb_bridge_smr_root();
    $out = dirname($root) . '/smr-demo-private';                      // same order as SMR's private_dir()
    if (is_dir($out) && is_writable($out)) return $d = $out;
    $cfg = $root . '/demo-data/private-path.php';
    if (is_file($cfg)) {
        if (!defined('SMR_DEMO')) define('SMR_DEMO', true);
        $n = (string) include $cfg;
        if (preg_match('/^p-[a-f0-9]{32}$/', $n) && is_dir($root . '/demo-data/' . $n)) return $d = $root . '/demo-data/' . $n;
    }
    return $d = '';
}
/* TutorBook's own data folder: inside SMR's private folder (never a public folder: SiteGround serves static files directly). */
function tb_bridge_data_dir(): string {
    $p = tb_bridge_smr_private();
    return $p !== '' ? $p . '/tutorbook-v2' : dirname(tb_bridge_smr_root()) . '/tutorbook-private-v2';
}
function tb_bridge_db(): ?PDO {
    static $pdo = false; if ($pdo !== false) return $pdo;
    $f = tb_bridge_smr_private() . '/demo.sqlite';
    if (!is_file($f)) return $pdo = null;
    try { $pdo = new PDO('sqlite:' . $f, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]); $pdo->exec('PRAGMA busy_timeout = 5000'); }
    catch (Throwable $e) { error_log('TutorBook bridge: ' . $e->getMessage()); $pdo = null; }
    return $pdo;
}
function tb_bridge_kv(string $k, string $def = ''): string {
    $db = tb_bridge_db(); if (!$db) return $def;
    try { $st = $db->prepare('SELECT v FROM ai_kv WHERE k = ?'); $st->execute([$k]); $v = $st->fetchColumn(); return $v === false ? $def : (string) $v; }
    catch (Throwable $e) { return $def; }
}
function tb_bridge_key(): string {
    static $k = null; if ($k !== null) return $k;
    $enc = tb_bridge_kv('key'); $kf = tb_bridge_smr_private() . '/mail.key';
    if ($enc === '' || !is_file($kf)) return $k = '';
    $b = base64_decode($enc, true); if ($b === false || strlen($b) < 29) return $k = '';
    $out = openssl_decrypt(substr($b, 28), 'aes-256-gcm', (string) file_get_contents($kf), OPENSSL_RAW_DATA, substr($b, 0, 12), substr($b, 12, 16));
    return $k = ($out === false ? '' : $out);
}
function tb_bridge_month(): string { return 'spent-' . (new DateTime('now', new DateTimeZone('Europe/London')))->format('Y-m'); }
function tb_bridge_ok(): bool { return (float) tb_bridge_kv(tb_bridge_month(), '0') < (float) (tb_bridge_kv('cap', '5') ?: 5); }
function tb_bridge_spend(float $usd): void {
    $db = tb_bridge_db(); if (!$db || $usd <= 0) return;
    try {
        $db->beginTransaction();
        $m = tb_bridge_month(); $st = $db->prepare('SELECT v FROM ai_kv WHERE k = ?'); $st->execute([$m]);
        $db->prepare('INSERT OR REPLACE INTO ai_kv (k, v) VALUES (?, ?)')->execute([$m, (string) ((float) ($st->fetchColumn() ?: 0) + $usd)]);
        $db->commit();
    } catch (Throwable $e) { if ($db->inTransaction()) $db->rollBack(); error_log('TutorBook bridge spend: ' . $e->getMessage()); }
}

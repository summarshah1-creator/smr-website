<?php
/* SMR Create: image (Nano Banana 3 / 2 / Pro) and video (Gemini Omni Flash) making with the owner's own Gemini API key.
   Owner only (SMR Admin login, same PIN). The key is pasted in Create ⚙, stored encrypted (mail_encrypt).
   Every result is kept in private storage; spend is counted per month at Google's listed prices and capped. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
require_once dirname(__DIR__) . '/demo-lib/mail.php';
header('X-Robots-Tag: noindex, nofollow');
date_default_timezone_set('Europe/London');

$a = (string) ($_GET['a'] ?? '');
$in = json_decode((string) file_get_contents('php://input'), true) ?: [];
$ipKey = 'admin:' . hash('sha256', client_ip());

/* Google's listed Gemini API prices (US$). Image: per picture. Video: per second of video. */
const CR_IMG = [
    'nb3' => ['name' => 'Nano Banana 3', 'ids' => ['gemini-nano-banana-3'], 'price' => ['1K' => 0.034, '2K' => 0.05, '4K' => 0.113, '8K' => 0.34]],
    'nb2' => ['name' => 'Nano Banana 2', 'ids' => ['gemini-3.1-flash-image', 'gemini-3.1-flash-image-preview'], 'price' => ['1K' => 0.067, '2K' => 0.101, '4K' => 0.151]],
    'pro' => ['name' => 'Nano Banana Pro', 'ids' => ['gemini-3-pro-image', 'gemini-3-pro-image-preview'], 'price' => ['1K' => 0.134, '2K' => 0.134, '4K' => 0.24]],
];
/* Video = Gemini Omni Flash (Interactions API). Veo isn't on this key (earlier jobs got 404s).
   About US$ per second of video at Gemini Omni 1.2 Flash rates ($12 per million video tokens, 5,792 tokens/s at 720p). */
const CR_VID_IDS = ['gemini-omni-1.2-flash', 'gemini-omni-1.1-flash', 'gemini-omni-flash-preview'];
const CR_VID_PRICE = ['360p' => 0.021, '720p' => 0.07, '1080p' => 0.104, '4k' => 0.21];
const CR_RATIOS = ['1:1', '4:5', '5:4', '3:4', '4:3', '2:3', '3:2', '9:16', '16:9', '21:9'];

function cr_db(): PDO {
    $p = db();
    $p->exec('CREATE TABLE IF NOT EXISTS cr_kv (k TEXT PRIMARY KEY, v TEXT)');
    $p->exec('CREATE TABLE IF NOT EXISTS cr_items (id TEXT PRIMARY KEY, kind TEXT, prompt TEXT, model TEXT, aspect TEXT, size TEXT, secs INTEGER,
        cost REAL, status TEXT, op TEXT, mid TEXT, file TEXT, mime TEXT, err TEXT, created INTEGER, done INTEGER)');
    static $cols = false;
    if (!$cols) {   // added 13 Dec: Google's interaction id (to extend/edit a video), the parent item, and the creative settings used
        $have = array_column($p->query('PRAGMA table_info(cr_items)')->fetchAll(), 'name');
        foreach (['iid' => "TEXT DEFAULT ''", 'parent' => "TEXT DEFAULT ''", 'opts' => "TEXT DEFAULT ''"] as $c => $t) if (!in_array($c, $have, true)) $p->exec("ALTER TABLE cr_items ADD COLUMN $c $t");
        $cols = true;
    }
    return $p;
}
function cr_kv(string $k, string $d = ''): string { $s = cr_db()->prepare('SELECT v FROM cr_kv WHERE k = ?'); $s->execute([$k]); $v = $s->fetchColumn(); return $v === false ? $d : (string) $v; }
function cr_set(string $k, string $v): void { cr_db()->prepare('INSERT OR REPLACE INTO cr_kv (k, v) VALUES (?, ?)')->execute([$k, $v]); }
function cr_key(): string { $e = cr_kv('key'); return $e !== '' ? mail_decrypt($e) : ''; }
function cr_cap(): float { return (float) cr_kv('cap', '0'); }   // 0 = no limit (owner: no extra layers)
function cr_spent(): float { return (float) cr_kv('spent-' . date('Y-m'), '0'); }
function cr_add(float $c): void { cr_set('spent-' . date('Y-m'), (string) (cr_spent() + $c)); }
function cr_dir(): string { $d = private_dir() . '/create'; if (!is_dir($d)) mkdir($d, 0700, true); return $d; }
function cr_cfg(): array {
    $k = cr_key();
    return ['key' => $k !== '', 'hint' => $k !== '' ? substr($k, 0, 6) . '…' . substr($k, -4) : '', 'cap' => cr_cap(), 'spent' => round(cr_spent(), 2), 'month' => date('F')];
}
function cr_pub(array $r): array {
    return ['id' => $r['id'], 'kind' => $r['kind'], 'prompt' => $r['prompt'], 'model' => $r['model'], 'aspect' => $r['aspect'], 'size' => $r['size'],
        'secs' => (int) $r['secs'], 'cost' => (float) $r['cost'], 'status' => $r['status'], 'err' => $r['err'], 'created' => (int) $r['created'],
        'canExtend' => $r['kind'] === 'video' && ($r['iid'] ?? '') !== '' && $r['status'] === 'done', 'mode' => $r['op'] ?? '', 'parent' => $r['parent'] ?? '', 'opts' => json_decode((string) ($r['opts'] ?? ''), true) ?: null,
        'url' => $r['status'] === 'done' ? '/create/api.php?a=file&id=' . $r['id'] . '&v=' . (int) $r['done'] : '',
        'thumb' => $r['status'] === 'done' && $r['kind'] === 'image' ? '/create/api.php?a=file&t=1&id=' . $r['id'] . '&v=' . (int) $r['done'] : ''];
}
function cr_row(string $id): ?array { $s = cr_db()->prepare('SELECT * FROM cr_items WHERE id = ?'); $s->execute([$id]); return $s->fetch() ?: null; }

/* One call to Google. Returns [http code, decoded json or raw string]. */
function cr_google(string $method, string $url, ?array $body = null, int $timeout = 170): array {
    $c = curl_init($url);
    $o = [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_HTTPHEADER => ['x-goog-api-key: ' . cr_key(), 'Content-Type: application/json']];
    if ($method === 'POST') { $o[CURLOPT_POST] = true; $o[CURLOPT_POSTFIELDS] = json_encode($body, JSON_UNESCAPED_SLASHES); }
    curl_setopt_array($c, $o);
    $res = curl_exec($c); $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE); $err = curl_error($c); curl_close($c);
    if ($res === false) return [0, ['error' => ['message' => 'No answer from Google (' . $err . ').']]];
    return [$code, json_decode((string) $res, true) ?: ['error' => ['message' => substr((string) $res, 0, 300)]]];
}
function cr_msg(int $code, array $j): string {
    $m = (string) ($j['error']['message'] ?? '');
    if ($code === 0) return $m ?: 'Couldn\'t reach Google. Try again.';
    if ($code === 400 && stripos($m, 'API key') !== false) return 'Google didn\'t accept your API key. Paste a new one in ⚙.';
    if ($code === 403 || stripos($m, 'billing') !== false) return 'Google says this key can\'t use this model. Check billing is on for the key\'s project in AI Studio.';
    if ($code === 429 && stripos($m, 'spending cap') !== false) return 'Your Google project has hit its monthly spending cap. Raise it at ai.studio/spend.';
    if ($code === 429) return stripos($m, 'quota') !== false ? 'You\'ve hit Google\'s limit for now (quota). Wait a minute and try again.' : 'Google is busy right now. Try again in a moment.';
    if ($code >= 500) return 'Google had a problem making this. Try again.';
    return 'Google: ' . ($m !== '' ? $m : 'error ' . $code);
}
function cr_thumb(string $src, string $dst): void {
    if (!function_exists('imagecreatefromstring')) return;
    $im = @imagecreatefromstring((string) file_get_contents($src)); if (!$im) return;
    $w = imagesx($im); $h = imagesy($im); $k = min(1, 720 / max($w, $h));
    $n = imagecreatetruecolor(max(1, (int) round($w * $k)), max(1, (int) round($h * $k)));
    imagecopyresampled($n, $im, 0, 0, 0, 0, imagesx($n), imagesy($n), $w, $h);
    imagejpeg($n, $dst, 82); imagedestroy($im); imagedestroy($n);
}
function cr_ref(array $r): ?array {
    $mime = (string) ($r['mime'] ?? ''); $data = (string) ($r['data'] ?? '');
    if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true) || $data === '' || strlen($data) > 12000000) return null;
    if (base64_decode($data, true) === false) return null;
    return ['mime' => $mime, 'data' => $data];
}

/* ---------- login (same PIN and limits as SMR Admin) ---------- */
if ($a === 'login') {
    if (too_many($ipKey, 6, 900) || too_many('admin:all', 20, 3600)) json_out(['error' => 'Too many attempts. Wait 15 minutes and try again.'], 429);
    $pin = preg_replace('/\s/', '', (string) ($in['pin'] ?? ''));
    if ($pin === '' || !password_verify($pin, admin_hash())) { note_fail($ipKey); note_fail('admin:all'); usleep(400000); json_out(['error' => 'Wrong PIN.'], 403); }
    json_out(['ok' => true] + admin_login_cookie());
}

$tok = admin_token();
if (!$tok) json_out(['error' => 'Please log in.', 'login' => true], 401);

/* Files (GET, cookie only) */
if ($a === 'file') {
    $r = cr_row((string) ($_GET['id'] ?? ''));
    if (!$r || $r['status'] !== 'done') { http_response_code(404); exit; }
    $p = cr_dir() . '/' . $r['file'];
    if (!empty($_GET['t']) && is_file($p . '.t.jpg')) { $p .= '.t.jpg'; $mime = 'image/jpeg'; } else $mime = $r['mime'];
    if (!is_file($p)) { http_response_code(404); exit; }
    $size = filesize($p); $start = 0; $end = $size - 1;
    header('Content-Type: ' . $mime); header('Accept-Ranges: bytes'); header('Cache-Control: private, max-age=31536000, immutable');
    if (!empty($_GET['dl'])) header('Content-Disposition: attachment; filename="smr-create-' . $r['id'] . '.' . pathinfo($r['file'], PATHINFO_EXTENSION) . '"');
    if (preg_match('/bytes=(\d*)-(\d*)/', $_SERVER['HTTP_RANGE'] ?? '', $m)) {
        if ($m[1] !== '') { $start = (int) $m[1]; if ($m[2] !== '') $end = min((int) $m[2], $end); } elseif ($m[2] !== '') $start = max(0, $size - (int) $m[2]);
        http_response_code(206); header("Content-Range: bytes $start-$end/$size");
    }
    header('Content-Length: ' . ($end - $start + 1));
    $f = fopen($p, 'rb'); fseek($f, $start); $left = $end - $start + 1;
    while ($left > 0 && !feof($f)) { $b = fread($f, min(65536, $left)); echo $b; $left -= strlen($b); }
    fclose($f); exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !hash_equals($tok['csrf'], (string) ($_SERVER['HTTP_X_CSRF'] ?? ''))) json_out(['error' => 'Please reload the page.'], 403);

if ($a === 'cfg') json_out(['cfg' => cr_cfg()]);

if ($a === 'list') {
    $s = cr_db()->query('SELECT * FROM cr_items ORDER BY created DESC LIMIT 120');
    json_out(['items' => array_map('cr_pub', $s->fetchAll()), 'cfg' => cr_cfg()]);
}

if ($a === 'settings') {
    if (isset($in['key'])) {
        $k = preg_replace('/[\s\x{200B}-\x{200D}\x{FEFF}"\']+/u', '', (string) $in['key']);   // spaces, line breaks, hidden characters, quotes
        $k = preg_replace('/^(GEMINI_API_KEY|GOOGLE_API_KEY|API_KEY|key)[:=]/i', '', $k);
        if ($k === '') cr_set('key', '');
        else {
            if (strlen($k) < 20 || strlen($k) > 300) json_out(['error' => 'That key looks too short. Copy the whole key from AI Studio → Get API key.'], 400);
            $c = curl_init('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1');
            curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_HTTPHEADER => ['x-goog-api-key: ' . $k]]);
            curl_exec($c); $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE); curl_close($c);
            if ($code !== 200) json_out(['error' => 'Google didn\'t accept that key (' . $code . '). Copy it again from AI Studio → Get API key.'], 400);
            cr_set('key', mail_encrypt($k));
        }
    }
    if (isset($in['cap'])) cr_set('cap', (string) max(0, min(100000, (float) $in['cap'])));
    json_out(['cfg' => cr_cfg()]);
}

if ($a === 'del') {
    $r = cr_row((string) ($in['id'] ?? ''));
    if ($r) { if ($r['file']) { @unlink(cr_dir() . '/' . $r['file']); @unlink(cr_dir() . '/' . $r['file'] . '.t.jpg'); } cr_db()->prepare('DELETE FROM cr_items WHERE id = ?')->execute([$r['id']]); }
    json_out(['ok' => true]);
}

if (cr_key() === '' && in_array($a, ['image', 'video'], true)) json_out(['error' => 'Add your Gemini API key in ⚙ first.', 'needKey' => true], 400);

/* ---------- image: one picture per call (the app sends several calls side by side) ---------- */
if ($a === 'image') {
    @set_time_limit(200);
    $mk = (string) ($in['model'] ?? 'nb3'); if (!isset(CR_IMG[$mk])) $mk = 'nb3';
    $size = (string) ($in['size'] ?? '2K'); if (!isset(CR_IMG[$mk]['price'][$size])) $size = '2K';
    $aspect = (string) ($in['aspect'] ?? '1:1'); if (!in_array($aspect, CR_RATIOS, true)) $aspect = '1:1';
    $prompt = trim((string) ($in['prompt'] ?? ''));
    if ($prompt === '' || mb_strlen($prompt) > 10000) json_out(['error' => 'Write what you want to see.'], 400);
    $cost = CR_IMG[$mk]['price'][$size];
    if (cr_cap() > 0 && cr_spent() + $cost > cr_cap()) json_out(['error' => 'This would go over your monthly limit ($' . cr_cap() . '). Raise it in ⚙.'], 400);
    $extra = trim(mb_substr((string) ($in['extra'] ?? ''), 0, 2000));
    $parts = [['text' => $prompt . ($extra !== '' ? "\n\n" . $extra : '')]];
    foreach (array_slice((array) ($in['refs'] ?? []), 0, 14) as $r) if ($x = cr_ref((array) $r)) $parts[] = ['inline_data' => ['mime_type' => $x['mime'], 'data' => $x['data']]];
    $body = ['contents' => [['role' => 'user', 'parts' => $parts]],
        'generationConfig' => ['responseModalities' => ['IMAGE'], 'imageConfig' => ['aspectRatio' => $aspect, 'imageSize' => $size]],
        // Owner: no extra restrictions. Google's adjustable filters set to their lowest; Google's own fixed protections still apply.
        'safetySettings' => array_map(fn($c) => ['category' => $c, 'threshold' => 'OFF'],
            ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT'])];
    if (!empty($in['search'])) $body['tools'] = [['google_search' => (object) []]];   // live Google information (dates, places, real products)
    $id = rand_token(9); $t0 = now();
    $last = [0, []];
    foreach (CR_IMG[$mk]['ids'] as $mid) {
        for ($try = 0; $try < 2; $try++) {
            $last = cr_google('POST', "https://generativelanguage.googleapis.com/v1beta/models/$mid:generateContent", $body);
            [$code, $j] = $last;
            if (in_array($code, [429, 500, 503], true) && $try === 0 && stripos(json_encode($j), 'spending cap') === false) { sleep(3); continue; }
            if ($code === 400 && isset($body['safetySettings']) && stripos(json_encode($j), 'safety') !== false) { unset($body['safetySettings']); $try--; continue; }
            if ($code === 400 && isset($body['tools'])) { unset($body['tools']); $try--; continue; }   // model without Search: make it anyway
            break;
        }
        [$code, $j] = $last;
        if ($code === 404) continue;          // that model name isn't on this key yet: try the next one
        if ($code !== 200) break;
        $img = null; $txt = '';
        foreach ($j['candidates'] ?? [] as $c) foreach ($c['content']['parts'] ?? [] as $p) {
            if (!$img && ($d = $p['inlineData'] ?? $p['inline_data'] ?? null)) $img = $d;
            if (isset($p['text'])) $txt .= $p['text'];
        }
        if (!$img) {
            $why = (string) ($j['promptFeedback']['blockReason'] ?? ($j['candidates'][0]['finishReason'] ?? ''));
            json_out(['error' => $why && $why !== 'STOP' ? 'Google wouldn\'t make this one (' . strtolower(str_replace('_', ' ', $why)) . '). Try rewording it.' : ($txt !== '' ? 'Google replied with text instead of a picture: ' . mb_substr($txt, 0, 200) : 'Google sent no picture back. Try again.')], 502);
        }
        $mime = (string) ($img['mimeType'] ?? $img['mime_type'] ?? 'image/png');
        $ext = $mime === 'image/jpeg' ? 'jpg' : ($mime === 'image/webp' ? 'webp' : 'png');
        $file = $id . '.' . $ext;
        file_put_contents(cr_dir() . '/' . $file, base64_decode((string) $img['data']));
        cr_thumb(cr_dir() . '/' . $file, cr_dir() . '/' . $file . '.t.jpg');
        cr_add($cost);
        cr_db()->prepare('INSERT INTO cr_items (id, kind, prompt, model, aspect, size, secs, cost, status, op, mid, file, mime, err, created, done, opts) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
            ->execute([$id, 'image', $prompt, $mk, $aspect, $size, 0, $cost, 'done', '', $mid, $file, $mime, '', $t0, now(), json_encode(is_array($in['opts'] ?? null) ? $in['opts'] : null)]);
        json_out(['item' => cr_pub(cr_row($id)), 'cfg' => cr_cfg()]);
    }
    json_out(['error' => cr_msg($last[0], $last[1])], 502);
}

/* ---------- video: answer at once, make it after the reply (takes ~40-70 s), the app polls ---------- */
function cr_mp4_secs(string $path): float {
    $f = fopen($path, 'rb'); if (!$f) return 0; $buf = fread($f, 4000000); fclose($f);
    $i = strpos($buf, 'mvhd'); if ($i === false) return 0;
    $v = ord($buf[$i + 4]);
    if ($v === 1) { $ts = unpack('N', substr($buf, $i + 24, 4))[1]; $du = unpack('J', substr($buf, $i + 28, 8))[1]; }
    else { $ts = unpack('N', substr($buf, $i + 16, 4))[1]; $du = unpack('N', substr($buf, $i + 20, 4))[1]; }
    return $ts ? $du / $ts : 0;
}
function cr_find_video($o) {
    if (!is_array($o)) return null;
    $mt = (string) ($o['mime_type'] ?? $o['mimeType'] ?? '');
    if (($o['type'] ?? '') === 'video' || strpos($mt, 'video') === 0) {
        if (!empty($o['data'])) return ['data', $o['data']];
        if (!empty($o['uri'])) return ['uri', $o['uri']];
    }
    foreach ($o as $v) if (is_array($v) && ($r = cr_find_video($v))) return $r;
    return null;
}
function cr_fetch_file(string $uri, string $dest): bool {
    $base = 'https://generativelanguage.googleapis.com/v1beta';
    if (preg_match('~/files/([A-Za-z0-9_-]+)~', $uri, $m) && strpos($uri, 'generativelanguage') !== false) {
        for ($i = 0; $i < 60; $i++) { [$c, $j] = cr_google('GET', "$base/files/{$m[1]}", null, 20); if ($c === 200 && in_array($j['state'] ?? 'ACTIVE', ['ACTIVE'], true)) break; if (($j['state'] ?? '') === 'FAILED') return false; sleep(4); }
        $uri = "$base/files/{$m[1]}:download?alt=media";
    }
    $fh = fopen($dest, 'wb'); $c = curl_init($uri);
    curl_setopt_array($c, [CURLOPT_FILE => $fh, CURLOPT_FOLLOWLOCATION => true, CURLOPT_TIMEOUT => 240, CURLOPT_HTTPHEADER => ['x-goog-api-key: ' . cr_key()]]);
    curl_exec($c); $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE); curl_close($c); fclose($fh);
    if ($code !== 200 || filesize($dest) < 1000) { @unlink($dest); return false; }
    return true;
}

if ($a === 'video') {
    $res = (string) ($in['res'] ?? '720p'); if (!isset(CR_VID_PRICE[$res])) $res = '720p';
    $aspect = (string) ($in['aspect'] ?? '9:16'); if (!in_array($aspect, ['16:9', '9:16'], true)) $aspect = '9:16';
    $mode = (string) ($in['mode'] ?? 'text'); if (!in_array($mode, ['text', 'start', 'startend', 'refs', 'extend', 'edit'], true)) $mode = 'text';
    $prompt = trim((string) ($in['prompt'] ?? ''));
    $extra = trim(mb_substr((string) ($in['extra'] ?? ''), 0, 2000));
    if ($prompt === '' || mb_strlen($prompt) > 10000) json_out(['error' => 'Describe the video you want.'], 400);
    /* length: 3-15 s (start + end frames and extensions: 3-10 s); 0 = let Google choose (10 s) */
    $secs = (int) ($in['secs'] ?? 0);
    $maxS = in_array($mode, ['startend', 'extend'], true) ? 10 : 15;
    if ($secs) $secs = max(3, min($maxS, $secs));
    $parent = null;
    if ($mode === 'extend' || $mode === 'edit') {
        $parent = cr_row((string) ($in['parent'] ?? ''));
        if (!$parent || $parent['kind'] !== 'video' || ($parent['iid'] ?? '') === '') json_out(['error' => 'That video can\'t be ' . ($mode === 'extend' ? 'extended' : 'edited') . '. Only videos made in SMR Create since 13 December can.'], 400);
        if ($mode === 'edit') $secs = 0;   // an edit keeps the clip's own length
        if ($mode === 'extend' && (int) $parent['secs'] + ($secs ?: 10) > 30) json_out(['error' => 'Google stops extended videos at 30 seconds in total. This one is ' . (int) $parent['secs'] . ' s.'], 400);
        $aspect = $parent['aspect']; $res = isset(CR_VID_PRICE[$parent['size']]) ? $parent['size'] : $res;
    }
    $est = round(CR_VID_PRICE[$res] * ($secs ?: ($parent ? max(3, (int) $parent['secs']) : 10)), 2);
    if (cr_cap() > 0 && cr_spent() + $est > cr_cap()) json_out(['error' => 'This could go over your monthly limit ($' . cr_cap() . '). Raise it in ⚙.'], 400);
    $imgs = []; foreach (array_slice((array) ($in['images'] ?? []), 0, 3) as $r) if ($x = cr_ref((array) $r)) $imgs[] = $x;
    $input = []; $task = 'text_to_video'; $lead = '';
    if ($mode === 'start' && $imgs) { $imgs = [$imgs[0]]; $task = 'image_to_video'; $lead = 'Start from <FIRST_FRAME>. '; }
    elseif ($mode === 'startend' && count($imgs) >= 2) { $imgs = array_slice($imgs, 0, 2); $task = 'image_to_video'; $lead = 'Start from <FIRST_FRAME> and end on <LAST_FRAME>. '; }
    elseif ($mode === 'refs' && $imgs) { $task = 'reference_to_video'; $tags = []; foreach ($imgs as $i => $_) $tags[] = "<IMAGE_REF_$i>"; $lead = 'Use ' . implode(', ', $tags) . ' as references. '; }
    elseif ($mode === 'extend') { $imgs = []; $task = 'extend'; $lead = 'Continue this video seamlessly from its last frame. '; }
    elseif ($mode === 'edit') { $imgs = []; $task = 'edit'; $lead = 'Edit this video: '; }
    else { $imgs = []; if ($mode !== 'text') $mode = 'text'; }
    foreach ($imgs as $x) $input[] = ['type' => 'image', 'data' => $x['data'], 'mime_type' => $x['mime']];
    $input[] = ['type' => 'text', 'text' => $lead . $prompt . ($extra !== '' ? "\n\n" . $extra : '')];
    $id = rand_token(9);
    cr_db()->prepare('INSERT INTO cr_items (id, kind, prompt, model, aspect, size, secs, cost, status, op, mid, file, mime, err, created, done, parent, opts) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([$id, 'video', $prompt, 'omni', $aspect, $res, $secs, 0, 'working', $mode, '', '', 'video/mp4', '', now(), 0, $parent ? $parent['id'] : '', json_encode(is_array($in['opts'] ?? null) ? $in['opts'] : null)]);
    json_out_then(['item' => cr_pub(cr_row($id))], function () use ($id, $input, $aspect, $res, $task, $secs, $parent) {
        @set_time_limit(600);
        $fail = function (string $m) use ($id) { cr_db()->prepare("UPDATE cr_items SET status='failed', err=?, done=? WHERE id=?")->execute([$m, now(), $id]); };
        $last = [0, []];
        $ids = $parent ? [(string) ($parent['mid'] ?: CR_VID_IDS[0])] : CR_VID_IDS;   // extend/edit stays on the model that made the clip
        foreach ($ids as $mid) {
            $rf = ['type' => 'video', 'aspect_ratio' => $aspect, 'resolution' => $res, 'delivery' => 'uri'];
            if ($secs) $rf['duration'] = $secs . 's';
            $body = ['model' => $mid, 'input' => $input, 'response_format' => $rf];
            if ($parent) $body['previous_interaction_id'] = $parent['iid'];
            if ($task !== 'text_to_video' && $task !== 'image_to_video') $body['generation_config'] = ['video_config' => ['task' => $task]];
            $note = '';
            for ($try = 0; $try < 4; $try++) {
                $last = cr_google('POST', 'https://generativelanguage.googleapis.com/v1beta/interactions', $body, 480);
                [$code, $j] = $last;
                if ($code !== 400) break;
                $msg = strtolower(json_encode($j));
                if (isset($body['generation_config']) && strpos($msg, 'task') !== false) { unset($body['generation_config']); continue; }   // older model without the task setting
                if (isset($body['response_format']['duration']) && strpos($msg, 'duration') !== false) { unset($body['response_format']['duration']); $note = 'length'; continue; }   // older model: Google picks the length
                if ($body['response_format']['resolution'] === '4k' && strpos($msg, 'resolution') !== false) { $body['response_format']['resolution'] = '1080p'; $note = '4k'; continue; }
                break;
            }
            [$code, $j] = $last;
            if ($code === 404 && !$parent) continue;
            if ($code !== 200) break;
            $hit = cr_find_video($j);
            if (!$hit) { $fail('Google sent no video back. Try again or reword it.'); return; }
            $file = $id . '.mp4'; $dest = cr_dir() . '/' . $file;
            $ok = $hit[0] === 'data' ? (bool) file_put_contents($dest, base64_decode((string) $hit[1])) : cr_fetch_file((string) $hit[1], $dest);
            if (!$ok) { $fail('The video was made but couldn\'t be downloaded from Google. Try again.'); return; }
            $len = cr_mp4_secs($dest) ?: ($secs ?: 10);
            $gotRes = $body['response_format']['resolution'];
            $billed = $task === 'extend' && $parent ? max(1, $len - (int) $parent['secs']) : $len;   // an extension returns the whole clip; you pay for the new part
            $cost = round(CR_VID_PRICE[$gotRes] * $billed, 2);
            cr_add($cost);
            cr_db()->prepare("UPDATE cr_items SET status='done', file=?, secs=?, cost=?, mid=?, size=?, iid=?, err=?, done=? WHERE id=?")
                ->execute([$file, (int) round($len), $cost, $mid, $gotRes, (string) ($j['id'] ?? ''), $note === '4k' ? 'Google made this one in 1080p: 4K isn\'t available on this model.' : '', now(), $id]);
            return;
        }
        $m = (string) ($last[1]['error']['message'] ?? '');
        $fail(stripos($m, 'filtered') !== false || stripos($m, 'policy') !== false ? 'Google blocked this video for its safety rules. Try rewording it.' : cr_msg($last[0], $last[1]));
    });
}

if ($a === 'poll') {
    $r = cr_row((string) ($in['id'] ?? ''));
    if (!$r) json_out(['error' => 'Not found.'], 404);
    if ($r['status'] === 'working' && now() - (int) $r['created'] > 900) {
        cr_db()->prepare("UPDATE cr_items SET status='failed', err=? WHERE id=?")->execute(['This took too long and was stopped. Try again.', $r['id']]);
        $r = cr_row($r['id']);
    }
    json_out(['item' => cr_pub($r), 'cfg' => cr_cfg()]);
}

json_out(['error' => 'Unknown action.'], 400);

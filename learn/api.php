<?php
/* SMR AI Edge: Learning Lab API. Owner actions need the SMR Admin login + CSRF.
   Bridge actions (inbox, queue) and the widget feed use their own secret key instead (see README.md). */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
require_once dirname(__DIR__) . '/demo-lib/ai.php';
require_once dirname(__DIR__) . '/demo-lib/learn.php';
header('X-Robots-Tag: noindex, nofollow');
date_default_timezone_set('Europe/London');
$a = (string) ($_GET['a'] ?? '');
$in = json_decode((string) file_get_contents('php://input'), true) ?: [];
$ipKey = 'admin:' . hash('sha256', client_ip());

/* ---------- laptop bridge + widget (own key, no login) ---------- */
if (in_array($a, ['inbox', 'queue', 'widget'], true)) {
    if (too_many('llb:' . client_ip(), 20, 900)) json_out(['error' => 'Too many tries.'], 429);
    if (!ll_bridge_ok()) { note_fail('llb:' . client_ip()); json_out(['error' => 'Wrong or missing bridge key.'], 403); }
    if ($a === 'inbox') { if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') json_out(['error' => 'POST only.'], 405); json_out(ll_inbox($in)); }
    if ($a === 'queue') json_out(['open' => ll_queue_open()]);
    if ($a === 'widget') json_out(ll_widget());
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

/* GET with the login cookie: narration audio */
if ($a === 'audio' || ($a === 'tts' && ($_SERVER['REQUEST_METHOD'] ?? '') === 'GET')) {
    try {
        if ($a === 'audio') { $s = ll_db()->prepare('SELECT audio FROM learn_videos WHERE id = ?'); $s->execute([(string) ($_GET['id'] ?? '')]); $f = ll_dir('audio') . '/' . basename((string) $s->fetchColumn()); }
        else {
            $id = (string) ($_GET['id'] ?? ''); $text = mb_substr((string) ($_GET['text'] ?? ''), 0, 600);
            if ($id !== '') { $it = ll_item($id); if (!$it) throw new RuntimeException('Not found');
                $text = isset($it['beats']) ? implode(' ', array_map(fn($b) => (string) ($b['say'] ?? ''), $it['beats'])) . ' ' . ($it['end']['sowhat'] ?? '')
                    : $it['title'] . '. ' . implode(' ', (array) ($it['lines'] ?? [])) . (!empty($it['metaphor']) ? ' Think of it like this: ' . $it['metaphor'] . '.' : ''); }
            $f = ll_tts($text, 'listen-' . ($id ?: 'text'));
        }
        if (!is_file($f)) { http_response_code(404); exit; }
        header('Content-Type: audio/mpeg'); header('Cache-Control: private, max-age=86400'); header('Content-Length: ' . filesize($f)); readfile($f); exit;
    } catch (Throwable $e) { http_response_code(409); header('Content-Type: text/plain'); echo $e->getMessage(); exit; }
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !hash_equals($tok['csrf'], (string) ($_SERVER['HTTP_X_CSRF'] ?? ''))) json_out(['error' => 'Please reload the page.'], 403);

try {
    switch ($a) {
        case 'feed':
            json_out_then(ll_feed(), function () { ll_tick(); });   // the cron also runs ll_tick; this keeps it moving if the cron isn't set up
        case 'state_save':
            $st = $in['state'] ?? []; $j = json_encode($st, JSON_UNESCAPED_UNICODE);
            if (strlen($j) > 200000) json_out(['error' => 'Too much saved state.'], 400);
            ll_set('state', $j); json_out(['ok' => true]);
        case 'cfg_save':
            foreach ((array) ($in['keys'] ?? []) as $k => $v) ll_key_save((string) $k, (string) $v);
            ll_cfg_save((array) ($in['cfg'] ?? []));
            json_out(['ok' => true, 'cfg' => ll_cfg_public()]);
        case 'explain':
            json_out(['html' => ll_explain((string) ($in['id'] ?? ''), (string) ($in['style'] ?? '')), 'cfg' => ll_cfg_public()]);
        case 'ask':
            $q = trim(mb_substr((string) ($in['q'] ?? ''), 0, 300)); if ($q === '') json_out(['error' => 'Type a question.'], 400);
            if (too_many('llask', 40, 3600)) json_out(['error' => 'That\'s a lot of questions this hour. Try again shortly.'], 429); note_fail('llask');
            json_out(['answer' => ll_ask((string) ($in['id'] ?? ''), $q), 'cfg' => ll_cfg_public()]);
        case 'playbook_save':
            $e = (array) ($in['entry'] ?? []); $id = preg_replace('/[^\w-]/', '', (string) ($e['id'] ?? '')); if ($id === '') json_out(['error' => 'No id.'], 400);
            ll_db()->prepare('INSERT OR REPLACE INTO learn_playbook (id, data, updated) VALUES (?,?,?)')->execute([$id, json_encode($e, JSON_UNESCAPED_UNICODE), time()]);
            json_out(['ok' => true]);
        case 'run':
            if (!ll_cfg()['research']) json_out(['error' => 'Switch Research on in Settings first.'], 400);
            foreach (array_keys(ll_strands()) as $id) ll_set('due_strand_' . $id, '0');
            ll_set('due_score', '0'); ll_set('written_' . date('Y-m-d'), '');
            $log = ll_tick(); json_out(['ok' => true, 'msg' => 'Checked sources: ' . implode(', ', array_slice($log, -3)), 'log' => $log]);
        case 'bridge_key':
            json_out(['key' => ll_bridge_key()]);
        case 'widget_loader':
            $url = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'smrgraphics.co.uk') . '/learn/api.php?a=widget&k=' . rawurlencode(ll_bridge_key());
            $code = "// SMR AI Edge: Learning Lab widget (Scriptable). Today's one thing + this month's spend.\nconst r = await new Request(" . json_encode($url) . ").loadJSON();\nconst w = new ListWidget(); w.backgroundColor = new Color('#0d0f13'); w.url = r.url;\nconst k = w.addText('LEARNING LAB'); k.font = Font.boldSystemFont(10); k.textColor = new Color('#c9f25a');\nw.addSpacer(4);\nconst t = w.addText(r.title); t.font = Font.boldSystemFont(14); t.textColor = Color.white(); t.minimumScaleFactor = .7;\nw.addSpacer();\nconst s = w.addText('£' + r.spent.toFixed(2) + ' of £' + r.cap + ' this month'); s.font = Font.systemFont(11); s.textColor = new Color('#a6a8b0');\nw.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);\nif (config.runsInWidget) Script.setWidget(w); else await w.presentMedium();\nScript.complete();";
            json_out(['code' => $code]);
        case 'log':
            json_out(['log' => ll_db()->query('SELECT at, what FROM learn_log ORDER BY id DESC LIMIT 60')->fetchAll(), 'costs' => ll_db()->query('SELECT at, kind, usd, note FROM learn_costs ORDER BY id DESC LIMIT 60')->fetchAll()]);
    }
    json_out(['error' => 'Unknown action.'], 400);
} catch (Throwable $e) { json_out(['error' => $e->getMessage()], 400); }

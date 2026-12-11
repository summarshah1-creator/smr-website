<?php
/* FR Packaging Savings Checker (smrgraphics.co.uk/frpacking): stands in for the artifact's claude.use('sample').
   Reads receipts and typed lists and matches them to FR's products through demo-lib/ai.php
   (the key saved in SMR Admin → Proofs ⚙, shared monthly cap). Per-visitor limit so it can't be abused.
   ?a=ping (GET) says whether the AI is set up, without spending anything. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
security_headers(false);
$a = (string) ($_GET['a'] ?? '');
$ip = client_ip();
if ($a === 'ping') {
    require_once dirname(__DIR__) . '/demo-lib/ai.php';
    $p = ai_public();
    json_out(['ai' => $p['on'], 'withinCap' => $p['spent'] < $p['cap'], 'curl' => function_exists('curl_init')]);
}
if ($a === 'ai') {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !same_origin()) json_out(['error' => 'POST only'], 405);
    $own = (bool) admin_token();
    if (!$own) { if (too_many('frai:' . $ip, 60, 3600)) json_out(['error' => 'rate_limited'], 429); note_fail('frai:' . $ip); }
    $raw = (string) file_get_contents('php://input');
    if (strlen($raw) > 8000000) json_out(['error' => 'too big'], 413);
    $in = json_decode($raw, true) ?: [];
    $prompt = mb_substr(trim((string) ($in['prompt'] ?? '')), 0, 60000);
    if ($prompt === '') json_out(['error' => 'empty'], 400);
    $content = [];
    foreach (array_slice((array) ($in['images'] ?? []), 0, 2) as $img) {
        if (!is_string($img) || !preg_match('#^data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$#', $img, $m)) continue;
        $content[] = ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => $m[1], 'data' => $m[2]]];
    }
    $content[] = ['type' => 'text', 'text' => $prompt];
    require_once dirname(__DIR__) . '/demo-lib/ai.php';
    $max = min(4000, max(300, (int) ($in['max'] ?? 2500)));
    try { json_out(['text' => ai_call($content, $max)]); }
    catch (Throwable $e) { json_out(['error' => 'unavailable', 'msg' => $e->getMessage()], 503); }
}
json_out(['error' => 'unknown action'], 404);

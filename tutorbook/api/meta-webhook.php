<?php
/* Meta webhook: Instagram and Facebook messages and comments, and WhatsApp Business messages, arrive here and land in
   Admin > Unified inbox. In the Meta developer dashboard, set the callback URL to this file and the verify token to TB_META_VERIFY. */
declare(strict_types=1);
define('TB_API', true);
require __DIR__ . '/bootstrap.php';
require __DIR__ . '/actions.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (TB_META_VERIFY !== '' && ($_GET['hub_verify_token'] ?? '') === TB_META_VERIFY) { echo (string)($_GET['hub_challenge'] ?? ''); exit; }
    http_response_code(403); exit;
}
$payload = file_get_contents('php://input') ?: '';
$appSecret = keys('meta')['appSecret'] ?? '';
if ($appSecret && !hash_equals('sha256=' . hash_hmac('sha256', $payload, $appSecret), $_SERVER['HTTP_X_HUB_SIGNATURE_256'] ?? '')) { http_response_code(400); exit; }
$ev = json_decode($payload, true) ?: [];
$add = function (string $platform, string $kind, string $from, string $text, string $senderId, ?string $remoteId = null) {
    $open = first_where('inbox', fn($m) => ($m['senderId'] ?? '') === $senderId && $m['platform'] === $platform && $m['kind'] === $kind && $kind === 'dm');
    if ($open) { $open['thread'][] = ['who' => 'them', 'text' => $text, 'at' => iso()]; $open['status'] = 'open'; $open['at'] = iso(); $open['text'] = $text; put('inbox', $open); }
    else put('inbox', ['platform' => $platform, 'kind' => $kind, 'from' => $from, 'text' => $text, 'senderId' => $senderId, 'remoteId' => $remoteId, 'at' => iso(), 'status' => 'open', 'thread' => [['who' => 'them', 'text' => $text, 'at' => iso()]]]);
    notify_role('admin', "New $platform $kind from $from", '#/admin/inbox');
};
foreach (($ev['entry'] ?? []) as $en) {
    $platform = ($ev['object'] ?? '') === 'instagram' ? 'instagram' : 'facebook';
    foreach (($en['messaging'] ?? []) as $m) if (!empty($m['message']['text']) && empty($m['message']['is_echo'])) $add($platform, 'dm', 'Messenger user', $m['message']['text'], (string)$m['sender']['id']);
    foreach (($en['changes'] ?? []) as $c) {
        $v = $c['value'] ?? [];
        if (($ev['object'] ?? '') === 'whatsapp_business_account') { foreach (($v['messages'] ?? []) as $w) if (($w['type'] ?? '') === 'text') $add('whatsapp', 'dm', $v['contacts'][0]['profile']['name'] ?? $w['from'], $w['text']['body'], (string)$w['from']); continue; }
        if (in_array($c['field'] ?? '', ['comments', 'feed'], true) && !empty($v['message'] ?? $v['text'] ?? '')) $add($platform, 'comment', $v['from']['name'] ?? $v['from']['username'] ?? 'Someone', (string)($v['message'] ?? $v['text']), (string)($v['from']['id'] ?? ''), (string)($v['comment_id'] ?? $v['id'] ?? ''));
    }
}
echo 'ok';

<?php
/* TutorBook live chat API: api/chat.php?a=<action>.
   Visitor: hello (GET), send, poll, botLocal, save, end, resume.  Staff (managers): list, get, reply, release, folder, remove, cfgGet, cfgSave.
   AI: Claude (Anthropic Messages API) with the key from Admin > Live chat (stored with the other keys, never sent to the browser)
   or TB_AI_KEY in config.php. The knowledge base and voice are assets/chat/knowledge.json plus the admin's edits (kv 'chatcfg').
   With no key, or over the monthly cap, the browser's built-in replies answer instead (same as demo mode). */
declare(strict_types=1);
define('TB_API', true);
require __DIR__ . '/bootstrap.php';
/* Optional host bridge (ai-bridge.php, not shipped in the zip): lends a key and a spending cap from the host site. */
if (is_file(__DIR__ . '/ai-bridge.php')) require_once __DIR__ . '/ai-bridge.php';

header('X-Frame-Options: SAMEORIGIN');
header('X-Robots-Tag: noindex');

const CHAT_FOLDERS = ['hot', 'warm', 'cold', 'junk', 'existing', 'tutor'];
const CHAT_PRICES = ['claude-haiku-5-5' => [0.10, 0.50], 'claude-sonnet-5-5' => [2.0, 10.0], 'claude-opus-5-5' => [4.0, 20.0]];

/* ---------- config ---------- */
function chat_defaults(): array {
    static $d = null;
    if ($d === null) $d = json_decode((string)@file_get_contents(dirname(__DIR__) . '/assets/chat/knowledge.json'), true) ?: [];
    return $d;
}
function chat_cfg(): array { return array_replace(chat_defaults(), kv_get('chatcfg', []) ?: []); }
function chat_key(): string { $k = keys('anthropic'); $v = (string)($k['apiKey'] ?? ''); if ($v === '' && defined('TB_AI_KEY')) $v = (string)TB_AI_KEY; if ($v === '' && function_exists('tb_bridge_key')) $v = (string)tb_bridge_key(); return $v; }
function chat_model(array $cfg): string { $m = (string)($cfg['model'] ?? ''); if (defined('TB_AI_MODEL') && TB_AI_MODEL) $m = (string)TB_AI_MODEL; return isset(CHAT_PRICES[$m]) ? $m : 'claude-haiku-5-5'; }
function chat_spent(): float { return (float)kv_get('chatspend-' . date('Y-m'), 0); }
function chat_ai_on(array $cfg): bool { return chat_key() !== '' && chat_spent() < chat_cap($cfg) && (!function_exists('tb_bridge_ok') || tb_bridge_ok()); }
function chat_cap(array $cfg): float { $c = (float)($cfg['monthlyCapUSD'] ?? 20); if (defined('TB_AI_CAP_MAX')) $c = min($c, (float)TB_AI_CAP_MAX); return $c; }
function chat_public_cfg(array $cfg): array {
    $o = array_intersect_key($cfg, array_flip(['enabled', 'assistantName', 'status', 'greeting', 'quickReplies', 'nudge', 'faqs', 'offers', 'facts']));
    $o['offers'] = array_values(array_filter($o['offers'] ?? [], fn($x) => !empty($x['on'])));
    return $o;
}

/* ---------- visitor's chat (cookie tb_chat = id.secret) ---------- */
function chat_cookie(string $v): void { setcookie('tb_chat', $v, ['expires' => time() + 86400 * 180, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']), 'httponly' => true, 'samesite' => 'Lax']); $_COOKIE['tb_chat'] = $v; }
function chat_mine(): ?array {
    $c = (string)($_COOKIE['tb_chat'] ?? ''); if (!preg_match('/^(cht_[a-f0-9]{12})\.([a-f0-9]{32})$/', $c, $m)) return null;
    $row = get('chats', $m[1]); if (!$row || !hash_equals((string)($row['secret'] ?? ''), $m[2])) return null;
    return $row;
}
function chat_new(array $d): array {
    rate_limit('chatnew', 8, 3600, 'Please wait a little before starting another chat.');
    $c = put('chats', ['id' => uid('cht'), 'secret' => bin2hex(random_bytes(16)), 'status' => 'open', 'mode' => 'ai', 'at' => iso(), 'msgs' => [],
        'page' => mb_substr(norm($d['page'] ?? ''), 0, 120), 'ref' => mb_substr(norm($d['ref'] ?? ''), 0, 200), 'lang' => mb_substr(norm($d['lang'] ?? ''), 0, 12), 'langName' => mb_substr(norm($d['langName'] ?? ''), 0, 40), 'browser' => mb_substr(norm($d['browser'] ?? ''), 0, 20),
        'lead' => ['folder' => 'cold', 'score' => 0], 'ip' => hash('sha256', client_ip() . 'tb'), 'ua' => mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 160)]);
    chat_cookie($c['id'] . '.' . $c['secret']);
    return $c;
}
function chat_out(array $c, string $since = ''): array {
    $msgs = array_values(array_filter($c['msgs'] ?? [], fn($m) => $since === '' || strcmp($m['at'], $since) > 0 || ($m['edited'] ?? '') > $since));
    return ['id' => $c['id'], 'status' => $c['status'] ?? 'open', 'mode' => $c['mode'] ?? 'ai', 'saved' => !empty($c['email']), 'name' => $c['name'] ?? '',
        'staffTyping' => !empty($c['staffTypingAt']) && time() - strtotime($c['staffTypingAt']) < 6,
        'msgs' => array_map(fn($m) => array_intersect_key($m, array_flip(['id', 'who', 'text', 'at', 'chips', 'offer', 'by', 'seen'])), $msgs)];
}
function chat_add(array &$c, string $who, string $text, array $extra = []): array {
    $at = (new DateTime('now', new DateTimeZone('UTC')))->format('Y-m-d\TH:i:s.v\Z');
    $lm = $c['msgs'] ? $c['msgs'][count($c['msgs']) - 1] : []; $prev = (string)($lm['at'] ?? '');   // keep times strictly increasing, so "messages since" never drops one
    if ($prev !== '' && strcmp($at, $prev) <= 0) { $t = DateTime::createFromFormat('Y-m-d\TH:i:s.v\Z', $prev, new DateTimeZone('UTC')); if ($t) $at = $t->modify('+1 millisecond')->format('Y-m-d\TH:i:s.v\Z'); }
    $m = ['id' => uid('m'), 'who' => $who, 'text' => mb_substr($text, 0, 2000), 'at' => $at] + $extra;
    $c['msgs'] = array_slice(array_merge($c['msgs'] ?? [], [$m]), -200);
    $c['at'] = iso(); $c['last'] = mb_substr($text, 0, 140); $c['lastWho'] = $who;
    if ($who === 'me') { $c['unread'] = (int)($c['unread'] ?? 0) + 1; $c['n'] = (int)($c['n'] ?? 0) + 1; }
    return $m;
}

/* ---------- leads: merge what the AI (or the built-in replies) worked out, then file it ---------- */
function chat_lead(array &$c, array $lead, bool $handoff): void {
    $old = $c['lead'] ?? [];
    foreach (['name', 'phone', 'email', 'child', 'year', 'subject', 'goal', 'when', 'mode', 'summary', 'why', 'language'] as $k) {
        $v = mb_substr(norm($lead[$k] ?? ''), 0, 300); if ($v !== '') $old[$k] = $v;
    }
    if (in_array($lead['folder'] ?? '', CHAT_FOLDERS, true) && empty($old['folderLocked'])) $old['folder'] = $lead['folder'];
    if (isset($lead['score'])) $old['score'] = max(0, min(100, (int)$lead['score']));
    $c['lead'] = $old;
    foreach (['name', 'phone', 'email'] as $k) if (empty($c[$k]) && !empty($old[$k])) $c[$k] = $old[$k];
    if (!empty($c['email']) && !filter_var($c['email'], FILTER_VALIDATE_EMAIL)) unset($c['email']);
    $folder = $old['folder'] ?? 'cold'; $who = $c['name'] ?? 'a visitor';
    $contact = !empty($c['phone']) || !empty($c['email']);
    // Serious lead with a way to reach them: becomes an enquiry once, then stays in step with it
    if ($contact && in_array($folder, ['hot', 'warm'], true)) {
        $e = !empty($c['enquiryId']) ? get('enquiries', $c['enquiryId']) : null;
        $row = array_merge($e ?? ['kind' => 'chat', 'status' => 'new', 'at' => iso(), 'source' => 'Live chat'], [
            'name' => $c['name'] ?? '', 'email' => $c['email'] ?? '', 'phone' => $c['phone'] ?? '', 'year' => $old['year'] ?? '', 'subject' => $old['subject'] ?? '',
            'childName' => $old['child'] ?? '', 'mode' => $old['mode'] ?? '', 'when' => $old['when'] ?? '', 'chatId' => $c['id'], 'folder' => $folder, 'score' => $old['score'] ?? 0,
            'message' => trim(($old['summary'] ?? '') . "\n\nFrom the live chat. Open Admin > Live chat to read it all."),
        ]);
        $row = put('enquiries', $row);
        if (empty($c['enquiryId'])) {
            $c['enquiryId'] = $row['id'];
            notify_role('admin', ($folder === 'hot' ? 'Hot lead' : 'New lead') . ' from the live chat: ' . $who, '#/admin/chat?c=' . $c['id']);
            $to = brand()['contact']['email'] ?? '';
            if ($to) send_mail($to, ($folder === 'hot' ? 'Hot lead' : 'New lead') . ' from the website chat: ' . $who,
                "Name: $who\nPhone: " . ($c['phone'] ?? '') . "\nEmail: " . ($c['email'] ?? '') . "\nYear: " . ($old['year'] ?? '') . "\nSubject: " . ($old['subject'] ?? '') .
                "\nScore: " . ($old['score'] ?? 0) . " (" . $folder . ")\n\n" . ($old['summary'] ?? '') . "\n\nRead the chat: " . TB_APP_URL . '/#/admin/chat?c=' . $c['id']);
        }
    }
    // Ready to book but no contact yet: tell the team once, so someone can jump in while they are still there
    if ($folder === 'hot' && !$contact && empty($c['hotPinged'])) { $c['hotPinged'] = iso(); notify_role('admin', 'Someone ready to book is in the live chat now. Jump in?', '#/admin/chat?c=' . $c['id']); }
    if ($handoff && empty($c['handoffAt'])) { $c['handoffAt'] = iso(); notify_role('admin', 'The live chat asked for a person: ' . $who, '#/admin/chat?c=' . $c['id']); }
}

/* ---------- Claude ---------- */
function chat_catalogue(): string {
    $out = "Lessons and prices (per hour; quote as \"from\", the team confirms the exact price):\n";
    foreach (rows('programmes') as $p) $out .= '- ' . ($p['name'] ?? '') . ' (' . ($p['level'] ?? '') . ', ' . (($p['format'] ?? '') === 'one' ? '1-to-1' : 'group') . ', ' . ($p['mode'] ?? '') . '): from ' . money_fmt((int)($p['rate'] ?? 0)) . " an hour\n";
    $prods = where('products', fn($p) => ($p['active'] ?? true) !== false);
    if ($prods) { $out .= "\nShop:\n"; foreach (array_slice($prods, 0, 40) as $p) $out .= '- ' . ($p['name'] ?? '') . ' [#/shop/p/' . ($p['id'] ?? '') . ']: ' . money_fmt((int)($p['price'] ?? 0)) . ': ' . mb_substr((string)($p['desc'] ?? ''), 0, 120) . "\n"; }
    $svc = where('services', fn($p) => ($p['active'] ?? true) !== false);
    if ($svc) { $out .= "\nPaid services (book at #/consultation?s=<id>):\n"; foreach ($svc as $p) $out .= '- ' . ($p['name'] ?? '') . ' [id ' . ($p['id'] ?? '') . ']: ' . money_fmt((int)($p['price'] ?? 0)) . (!empty($p['mins']) ? ', ' . $p['mins'] . ' minutes' : '') . (!empty($p['credit']) ? ', comes off the first month' : '') . '. ' . mb_substr((string)($p['short'] ?? ''), 0, 140) . "\n"; }
    $s = settings(); if (!empty($s['notice'])) $out .= "\nCurrent notice on the website: " . $s['notice'] . "\n";
    return $out;
}
function chat_schema(array $cfg): array {
    $offers = array_merge([''], array_values(array_map(fn($o) => (string)$o['id'], array_filter($cfg['offers'] ?? [], fn($o) => !empty($o['on'])))));
    $str = ['type' => 'string'];
    $lead = ['type' => 'object', 'additionalProperties' => false,
        'properties' => ['folder' => ['type' => 'string', 'enum' => CHAT_FOLDERS], 'score' => ['type' => 'integer'], 'why' => $str, 'summary' => $str, 'name' => $str, 'phone' => $str, 'email' => $str, 'child' => $str, 'year' => $str, 'subject' => $str, 'goal' => $str, 'when' => $str, 'mode' => $str, 'language' => $str],
        'required' => ['folder', 'score', 'why', 'summary', 'name', 'phone', 'email', 'child', 'year', 'subject', 'goal', 'when', 'mode', 'language']];
    return ['type' => 'object', 'additionalProperties' => false,
        'properties' => ['reply' => $str, 'chips' => ['type' => 'array', 'items' => $str], 'offer' => ['type' => 'string', 'enum' => $offers], 'handoff' => ['type' => 'boolean'], 'lead' => $lead],
        'required' => ['reply', 'chips', 'offer', 'handoff', 'lead']];
}
function chat_system(array $cfg): array {
    $faq = ''; foreach ($cfg['faqs'] ?? [] as $f) if (!empty($f['q'])) $faq .= 'Q: ' . $f['q'] . "\nA: " . ($f['a'] ?? '') . "\n\n";
    $off = ''; foreach ($cfg['offers'] ?? [] as $o) if (!empty($o['on'])) $off .= '- id "' . $o['id'] . '": ' . $o['title'] . '. ' . ($o['pitch'] ?? '') . ' Suggest when: ' . ($o['when'] ?? '') . "\n";
    $fixed = ($cfg['persona'] ?? '') . "\n\n# Guiding parents to book\n" . ($cfg['sales'] ?? '') . "\n\n# Facts about TutorBook (only use these)\n" . ($cfg['facts'] ?? '') .
        "\n\n# Answers the owner wrote (use them, in your own words)\n" . $faq . "# Next steps you can offer (set \"offer\" to the id to show a button card under your reply; empty when nothing fits)\n" . $off .
        "\n# Sorting the chat for the team\n" . ($cfg['leadRules'] ?? '') . "\n\n# Never\n" . ($cfg['never'] ?? '') .
        "\n\n# Output\nAnswer with JSON only. reply: your message to the visitor (plain text, blank line between bubbles). chips: 0 to 4 short tap-replies the visitor might send next, in their language, under 30 characters each. offer: one offer id or empty. handoff: true when a person from the team should take over. lead: your current read of the whole chat (folder, score 0-100, why in a few words, summary in one or two lines for the team, and any details they gave: their name, phone, email, child's first name, year group, subject, goal, timing, online or centre, language). Use empty strings for anything unknown.";
    return [['type' => 'text', 'text' => $fixed], ['type' => 'text', 'text' => chat_catalogue(), 'cache_control' => ['type' => 'ephemeral']]];
}
function chat_ai(array $c, array $cfg): ?array {
    @set_time_limit(60);
    $key = chat_key(); if ($key === '' || !chat_ai_on($cfg)) return null;
    $model = chat_model($cfg); $msgs = [];
    $list = array_slice($c['msgs'] ?? [], -30); $n = count($list);
    foreach ($list as $i => $m) {
        if ($m['who'] === 'sys') continue;
        $role = $m['who'] === 'me' ? 'user' : 'assistant';
        $t = (string)$m['text']; if ($m['who'] === 'staff') $t = '[' . ($m['by'] ?? 'Team member') . ' from the TutorBook team wrote:] ' . $t;
        if ($i < $n - 6) $t = mb_substr($t, 0, 700);
        if ($msgs && end($msgs)['role'] === $role) { $msgs[count($msgs) - 1]['content'] .= "\n\n" . $t; continue; }
        $msgs[] = ['role' => $role, 'content' => $t];
    }
    while ($msgs && $msgs[0]['role'] !== 'user') array_shift($msgs);
    if (!$msgs || end($msgs)['role'] !== 'user') return null;
    $lg = ($c['lang'] ?? '') ?: 'en'; $ln = ($c['langName'] ?? '') ?: ($lg === 'en' ? 'English' : $lg);
    $ctx = 'Page they are on: ' . ($c['page'] ?: '/') . '. Language picked in the chat: ' . $ln . ' (' . $lg . ')' . ($lg === 'en' ? '' : '. Write your reply and chips in ' . $ln . ' in its own script' . ($lg === 'ur' ? ' (Urdu letters, as in اردو, never Roman Urdu)' : ($lg === 'pa' ? ' (Gurmukhi)' : ($lg === 'hi' ? ' (Devanagari)' : ($lg === 'bn' ? ' (Bengali letters)' : '')))) . ', even if they type in English. Only if they write ' . $ln . ' in English letters themselves (like Roman Urdu or Banglish), reply the same way they wrote') . '. Browser language: ' . (($c['browser'] ?? '') ?: 'unknown') . '. UK time now: ' . date('D j M Y, H:i') . '.';
    if (!empty($c['name']) || !empty($c['email'])) $ctx .= ' They saved the chat as ' . ($c['name'] ?? '') . ' ' . ($c['email'] ?? '') . '.';
    $msgs[count($msgs) - 1]['content'] = "(Context, not from the visitor: $ctx)\n\n" . $msgs[count($msgs) - 1]['content'];
    $body = ['model' => $model, 'max_tokens' => 2000, 'system' => chat_system($cfg), 'messages' => $msgs,
        'output_config' => ['effort' => 'low', 'format' => ['type' => 'json_schema', 'schema' => chat_schema($cfg)]]];
    $ch = curl_init(defined('TB_AI_URL') ? TB_AI_URL : 'https://api.anthropic.com/v1/messages');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_TIMEOUT => 25, CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE),
        CURLOPT_HTTPHEADER => ['x-api-key: ' . $key, 'anthropic-version: 2023-06-01', 'content-type: application/json']]);
    $raw = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    $j = json_decode((string)$raw, true) ?: [];
    if ($code !== 200) { error_log('chat AI ' . $code . ': ' . mb_substr((string)$raw, 0, 400)); kv_set('chatlasterr', ['at' => iso(), 'code' => $code, 'msg' => (string)($j['error']['message'] ?? 'no answer')]); return null; }
    $u = $j['usage'] ?? []; [$pin, $pout] = CHAT_PRICES[$model];
    $cost = ((int)($u['input_tokens'] ?? 0) * $pin + (int)($u['cache_creation_input_tokens'] ?? 0) * $pin * 1.25 + (int)($u['cache_read_input_tokens'] ?? 0) * $pin * 0.1 + (int)($u['output_tokens'] ?? 0) * $pout) / 1e6;
    kv_set('chatspend-' . date('Y-m'), chat_spent() + $cost);
    if (function_exists('tb_bridge_spend')) tb_bridge_spend($cost);
    if (($j['stop_reason'] ?? '') === 'refusal') return ['reply' => "Sorry, I can't help with that one here. If it's about lessons, I'm all yours, or I can pass you to the team.", 'chips' => ['Talk to the team'], 'offer' => '', 'handoff' => false, 'lead' => []];
    $t = ''; foreach ($j['content'] ?? [] as $b) if (($b['type'] ?? '') === 'text') $t .= $b['text'];
    $o = json_decode($t, true);
    if (!is_array($o) || trim((string)($o['reply'] ?? '')) === '') return null;
    return $o;
}

/* ---------- helpers for actions ---------- */
function body_json(): array { $raw = file_get_contents('php://input') ?: '{}'; if (strlen($raw) > 200000) fail('Too large.', 413); $d = json_decode($raw, true); return is_array($d) ? $d : []; }
function chat_mail_copy(array $c, string $intro): bool {
    if (empty($c['email'])) return false;
    $b = brand(); $t = $intro . "\n\n";
    foreach ($c['msgs'] ?? [] as $m) if ($m['who'] !== 'sys') $t .= ($m['who'] === 'me' ? 'You' : ($m['who'] === 'staff' ? ($m['by'] ?? 'TutorBook') : ($b['name'] ?? 'TutorBook'))) . ': ' . $m['text'] . "\n\n";
    $t .= "\n" . ($b['name'] ?? 'TutorBook') . ' · ' . ($b['contact']['phone'] ?? '') . ' · ' . ($b['contact']['email'] ?? '') . "\nYou got this email because you asked for a copy of your chat. It isn't marketing.";
    return send_mail((string)$c['email'], 'Your chat with ' . ($b['name'] ?? 'TutorBook'), $t);
}

/* ---------- router ---------- */
$a = preg_replace('/[^A-Za-z]/', '', (string)($_GET['a'] ?? ''));
try {
    session_boot();
    $cfg = chat_cfg();
    if ($a === 'hello') {
        $c = chat_mine();
        json_out(['ok' => true, 'csrf' => $_SESSION['csrf'], 'ai' => chat_ai_on($cfg), 'cfg' => chat_public_cfg($cfg), 'chat' => $c ? chat_out($c) : null]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Use POST.', 405);
    csrf_check();
    $d = body_json();

    /* ----- visitor ----- */
    if ($a === 'send') {
        if (empty($cfg['enabled'])) fail('The chat is closed just now. Please call or WhatsApp us.', 503);
        rate_limit('chatsend', 30, 600, 'You are sending messages very fast. Give it a minute.');
        $text = trim(mb_substr((string)($d['text'] ?? ''), 0, 1000)); if ($text === '') fail('Type a message first.');
        $c = chat_mine(); if (!$c || ($c['status'] ?? '') === 'ended') $c = chat_new($d);
        if (!empty($d['page'])) $c['page'] = mb_substr(norm($d['page']), 0, 120);
        if (!empty($d['lang'])) { $c['lang'] = mb_substr(norm($d['lang']), 0, 12); $c['langName'] = mb_substr(norm($d['langName'] ?? ''), 0, 40); }
        $mine = chat_add($c, 'me', $text);
        $c = put('chats', $c);
        $human = ($c['mode'] ?? 'ai') === 'human' && !empty($c['humanAt']) && time() - strtotime($c['humanAt']) < 1800;
        if ($human) { session_write_close(); json_out(['chat' => chat_out($c, $mine['at']), 'mine' => $mine['id'], 'human' => true]); }
        session_write_close();
        $o = chat_ai($c, $cfg);
        $c = get('chats', $c['id']) ?? $c;
        if (!$o) json_out(['chat' => chat_out($c, $mine['at']), 'mine' => $mine['id'], 'local' => true]);
        foreach ($c['msgs'] as &$m) if ($m['who'] === 'me') $m['seen'] = true; unset($m);
        $chips = array_slice(array_values(array_filter(array_map(fn($x) => mb_substr(norm($x), 0, 40), (array)($o['chips'] ?? [])))), 0, 4);
        chat_add($c, 'bot', trim((string)$o['reply']), ['chips' => $chips, 'offer' => (string)($o['offer'] ?? '')]);
        chat_lead($c, (array)($o['lead'] ?? []), !empty($o['handoff']));
        $c = put('chats', $c);
        json_out(['chat' => chat_out($c, $mine['at']), 'mine' => $mine['id']]);
    }
    if ($a === 'botLocal') {   // built-in replies (no AI key or over the cap): the browser worked out the answer, the server keeps the record
        $c = chat_mine(); if (!$c) fail('No chat.', 404);
        $last = end($c['msgs']); if (!$last || $last['who'] !== 'me') json_out(['chat' => chat_out($c, (string)($d['since'] ?? ''))]);
        foreach ($c['msgs'] as &$m) if ($m['who'] === 'me') $m['seen'] = true; unset($m);
        chat_add($c, 'bot', mb_substr(trim((string)($d['reply'] ?? '')), 0, 1200), ['chips' => array_slice(array_map(fn($x) => mb_substr(norm($x), 0, 40), (array)($d['chips'] ?? [])), 0, 4), 'offer' => preg_replace('/[^a-z0-9_-]/i', '', (string)($d['offer'] ?? '')), 'local' => true]);
        chat_lead($c, (array)($d['lead'] ?? []), !empty($d['handoff']));
        $c = put('chats', $c);
        json_out(['chat' => chat_out($c, (string)($d['since'] ?? ''))]);
    }
    if ($a === 'poll') {
        $c = chat_mine(); if (!$c) json_out(['chat' => null]);
        if (!empty($d['seen'])) { $ch = false; foreach ($c['msgs'] as &$m) if ($m['who'] === 'staff' && empty($m['seen'])) { $m['seen'] = true; $ch = true; } unset($m); if ($ch) $c = put('chats', $c); }
        json_out(['chat' => chat_out($c, (string)($d['since'] ?? ''))]);
    }
    if ($a === 'save') {   // name + email so they can pick the chat up later; marketing is a separate, optional yes
        rate_limit('chatsave', 6, 3600);
        $email = strtolower(norm($d['email'] ?? '')); if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Check the email address.');
        $c = chat_mine() ?? chat_new($d);
        $c['email'] = $email; if (norm($d['name'] ?? '') !== '') $c['name'] = mb_substr(norm($d['name']), 0, 80);
        if (norm($d['phone'] ?? '') !== '') $c['phone'] = mb_substr(norm($d['phone']), 0, 30);
        $c['resume'] = $c['resume'] ?? bin2hex(random_bytes(16));
        $c['marketing'] = !empty($d['marketing']);
        $c['consent'] = ['marketing' => $c['marketing'], 'at' => iso(), 'wording' => mb_substr((string)($d['wording'] ?? ''), 0, 300), 'ip' => hash('sha256', client_ip() . 'tb')];
        $lead = $c['lead'] ?? []; $lead['email'] = $email; if (!empty($c['name'])) $lead['name'] = $c['name'];
        if (($lead['folder'] ?? 'cold') === 'cold') $lead['folder'] = 'warm';
        chat_lead($c, $lead, false);
        chat_add($c, 'sys', 'Chat saved to ' . $email);
        $c = put('chats', $c);
        $link = TB_APP_URL . '/?chat=' . $c['resume'];
        chat_mail_copy($c, "Hi" . (!empty($c['name']) ? ' ' . $c['name'] : '') . ",\n\nHere's your chat with us so far. To carry on where you left off, open this link:\n" . $link);
        json_out(['ok' => true, 'chat' => chat_out($c)]);
    }
    if ($a === 'resume') {
        $tok = preg_replace('/[^a-f0-9]/', '', (string)($d['token'] ?? ''));
        $c = strlen($tok) === 32 ? first_where('chats', fn($x) => hash_equals((string)($x['resume'] ?? ''), $tok)) : null;
        if (!$c) fail('That chat link has expired. Start a new chat any time.', 404);
        if (($c['status'] ?? '') === 'ended') { $c['status'] = 'open'; }
        chat_add($c, 'sys', 'Picked up again'); $c = put('chats', $c);
        chat_cookie($c['id'] . '.' . $c['secret']);
        json_out(['chat' => chat_out($c)]);
    }
    if ($a === 'end') {
        $c = chat_mine(); if (!$c) json_out(['ok' => true]);
        $c['status'] = 'ended'; $c['endedAt'] = iso(); chat_add($c, 'sys', 'Chat ended'); $c = put('chats', $c);
        $sent = !empty($d['copy']) ? chat_mail_copy($c, "Here's a copy of your chat with us.") : false;
        setcookie('tb_chat', '', ['expires' => time() - 3600, 'path' => '/']);
        json_out(['ok' => true, 'emailed' => $sent]);
    }
    if ($a === 'copy') { $c = chat_mine(); if (!$c) fail('No chat.', 404); rate_limit('chatcopy', 4, 3600); json_out(['ok' => chat_mail_copy($c, "Here's a copy of your chat with us.")]); }

    /* ----- staff ----- */
    // staff need the 'forms' privilege for chats ('settings' for the AI setup); older installs without privileges fall back to managers
    $u = function_exists('need_perm') ? need_perm(in_array($a, ['cfgGet', 'cfgSave'], true) ? 'settings' : 'forms') : need('manager');
    $staffName = fn() => explode(' ', (string)($u['name'] ?? 'TutorBook'))[0];
    if ($a === 'list') {
        $out = [];
        foreach (rows('chats') as $c) if (!empty($c['msgs'])) $out[] = array_intersect_key($c, array_flip(['id', 'at', 'status', 'mode', 'name', 'email', 'phone', 'last', 'lastWho', 'unread', 'n', 'lead', 'page', 'enquiryId', 'handoffAt', 'marketing', 'createdAt']));
        usort($out, fn($x, $y) => strcmp($y['at'], $x['at']));
        json_out(['chats' => array_slice($out, 0, 400), 'ai' => chat_ai_on($cfg), 'spent' => round(chat_spent(), 4)]);
    }
    $c = isset($d['id']) ? get('chats', (string)$d['id']) : null;
    if (in_array($a, ['get', 'reply', 'release', 'folder', 'remove', 'typing'], true) && !$c) fail('Chat not found.', 404);
    if ($a === 'get') { $c['unread'] = 0; put('chats', $c); unset($c['secret'], $c['resume']); json_out(['chat' => $c]); }
    if ($a === 'typing') { $c['staffTypingAt'] = iso(); put('chats', $c); json_out(['ok' => true]); }
    if ($a === 'reply') {
        $text = trim(mb_substr((string)($d['text'] ?? ''), 0, 2000)); if ($text === '') fail('Type a reply first.');
        if (($c['mode'] ?? 'ai') !== 'human') chat_add($c, 'sys', $staffName() . ' from the team joined the chat');
        $c['mode'] = 'human'; $c['humanAt'] = iso(); $c['unread'] = 0; unset($c['staffTypingAt']);
        if (($c['status'] ?? '') === 'ended') $c['status'] = 'open';
        foreach ($c['msgs'] as &$m) if ($m['who'] === 'me') $m['seen'] = true; unset($m);
        chat_add($c, 'staff', $text, ['by' => $staffName()]);
        $c = put('chats', $c); unset($c['secret'], $c['resume']); json_out(['chat' => $c]);
    }
    if ($a === 'release') { $c['mode'] = 'ai'; unset($c['humanAt']); chat_add($c, 'sys', 'The assistant is back. The team can still jump in.'); $c = put('chats', $c); unset($c['secret'], $c['resume']); json_out(['chat' => $c]); }
    if ($a === 'folder') {
        $f = (string)($d['folder'] ?? ''); if (!in_array($f, CHAT_FOLDERS, true)) fail('Pick a folder.');
        $c['lead']['folder'] = $f; $c['lead']['folderLocked'] = true;
        if (!empty($c['enquiryId']) && ($e = get('enquiries', $c['enquiryId']))) { $e['folder'] = $f; put('enquiries', $e); }
        $c = put('chats', $c); unset($c['secret'], $c['resume']); json_out(['chat' => $c]);
    }
    if ($a === 'remove') { del('chats', $c['id']); put('log', ['at' => iso(), 'by' => $u['id'], 'what' => 'delete chat', 'id' => $c['id']]); json_out(['ok' => true]); }
    if ($a === 'cfgGet') {
        json_out(['cfg' => $cfg, 'defaults' => chat_defaults(), 'ai' => chat_ai_on($cfg), 'hasKey' => chat_key() !== '', 'keyInConfig' => defined('TB_AI_KEY') && TB_AI_KEY !== '',
            'spent' => round(chat_spent(), 4), 'lastError' => kv_get('chatlasterr'), 'model' => chat_model($cfg), 'owner' => $u['role'] === 'owner']);
    }
    if ($a === 'cfgSave') {
        $in = (array)($d['cfg'] ?? []); $keep = array_flip(array_keys(chat_defaults()));
        $new = array_intersect_key($in, $keep);
        if (isset($new['model']) && !isset(CHAT_PRICES[$new['model']])) unset($new['model']);
        if (isset($new['monthlyCapUSD'])) $new['monthlyCapUSD'] = max(0, min(500, (float)$new['monthlyCapUSD']));
        if (!empty($d['reset'])) $new = [];
        kv_set('chatcfg', $new);
        put('log', ['at' => iso(), 'by' => $u['id'], 'what' => 'live chat settings', 'id' => 'chatcfg']);
        json_out(['ok' => true, 'cfg' => chat_cfg()]);
    }
    fail('Unknown action.', 404);
} catch (ApiError $e) {
    $code = $e->getCode(); json_out(['error' => $e->getMessage()], $code >= 400 && $code < 600 ? $code : 400);
} catch (Throwable $e) {
    error_log('[chat ' . $a . '] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    json_out(['error' => 'Something went wrong on our side. Please try again.'], 500);
}

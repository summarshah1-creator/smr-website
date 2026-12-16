<?php
/* Nasons Farm Fresh platform preview (smrgraphics.co.uk/nasons): the live AI chat for the retail app and the trade portal.
   Uses the owner's Claude key through demo-lib/ai.php (key saved in SMR Admin → Proofs ⚙, shared monthly cap).
   The key never reaches the browser. The system prompt is kept here (persona-<mode>.md beside this file if present),
   so the endpoint can't be used as a general free AI. Limits: 40 messages/hour per visitor, own Nasons cap per month.
   ?a=ping (GET) = is the AI set up (spends nothing). ?a=chat (POST JSON {mode, messages:[{role,text}], context, images?:[one data: URL ≤1600px JPEG of a shopping list]}). */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
security_headers(false);
header('X-Robots-Tag: noindex, nofollow');
require_once dirname(__DIR__) . '/demo-lib/ai.php';

const NAS_CAP = 5.0;   // $ per month for the Nasons preview, on top of (inside) the shared ai.php cap
function nas_spent(): float { return (float) ai_kv('nasons-spent-' . date('Y-m'), '0'); }

$a = (string) ($_GET['a'] ?? '');
$ip = client_ip();
if ($a === 'ping') {
    $p = ai_public();
    json_out(['ai' => $p['on'], 'withinCap' => $p['spent'] < $p['cap'] && nas_spent() < NAS_CAP]);
}
if ($a === 'chat') {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !same_origin()) json_out(['error' => 'POST only'], 405);
    $own = (bool) admin_token();
    if (!$own) { if (too_many('nasai:' . $ip, 40, 3600)) json_out(['error' => 'rate_limited'], 429); note_fail('nasai:' . $ip); }
    if (nas_spent() >= NAS_CAP) json_out(['error' => 'cap'], 503);
    $raw = (string) file_get_contents('php://input');
    if (strlen($raw) > 4000000) json_out(['error' => 'too big'], 413);
    $in = json_decode($raw, true) ?: [];
    $mode = ($in['mode'] ?? '') === 'trade' ? 'trade' : 'retail';
    $msgs = array_slice((array) ($in['messages'] ?? []), -12);
    $talk = '';
    foreach ($msgs as $m) {
        $who = (($m['role'] ?? '') === 'assistant') ? 'Nasons' : 'Customer';
        $t = mb_substr(trim((string) ($m['text'] ?? '')), 0, 2000);
        if ($t !== '') $talk .= $who . ': ' . $t . "\n";
    }
    if ($talk === '') json_out(['error' => 'empty'], 400);
    $ctx = mb_substr(trim((string) ($in['context'] ?? '')), 0, 24000);

    $pf = __DIR__ . '/persona-' . $mode . '.md';
    $persona = is_file($pf) ? (string) file_get_contents($pf) : '';
    $system = "You are the live chat assistant for Nasons Farm Fresh, a halal butcher and halal meat wholesaler in Luton since 1985 "
        . "(97–105 Wingate Road, LU4 8PZ; phone 01582 455922; WhatsApp 07481 770435). This is the "
        . ($mode === 'trade' ? 'trade portal for takeaways, restaurants and caterers' : 'customer app for families ordering for collection or delivery')
        . ". Prices in this preview are demo prices.\n"
        . "Rules: only help with Nasons products, orders, cuts, recipes, delivery, collection, payment and the account. Politely decline anything else. "
        . "Reply in the customer's language and script, matching how they write (Roman Urdu, Banglish, mixed English is fine). Understand bad spelling and typos; "
        . "if unsure, ask 'did you mean…?' with one or two options. Sound like a friendly, professional person, short replies, a few emojis at most. "
        . "Put key facts in **bold**: prices, quantities, weights, times, cut-offs, totals. Never invent prices, stock or allergens: use only the context below; "
        . "if it isn't there, say you'll check and offer WhatsApp or a support ticket. Never promise interest charges or credit; pay in 3 is interest-free through Klarna or Clearpay. "
        . "To suggest products, add a line at the end: PRODUCTS: id1, id2 (ids from the context). To add to basket, add: ADD: id x qty.\n"
        . ($persona !== '' ? "\n" . $persona . "\n" : '')
        . ($ctx !== '' ? "\nContext (catalogue, basket, account):\n" . $ctx : '');

    $before = ai_spent();
    try {
        $content = [];
        foreach (array_slice((array) ($in['images'] ?? []), 0, 1) as $img) {   // photo of a shopping list (one per message)
            if (!is_string($img) || strlen($img) > 2500000 || !preg_match('#^data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$#', $img, $m)) continue;
            $content[] = ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => $m[1], 'data' => $m[2]]];
        }
        $ask = $content ? "The customer sent a photo of a shopping list. Read every line (handwriting, any language, typos), match each item to the catalogue, "
            . "say which you matched and ask about any you couldn't read or don't stock. End with ADD lines for the matches.\n" : '';
        $content[] = ['type' => 'text', 'text' => $ask . "Conversation so far:\n" . $talk . "\nWrite Nasons' next reply."];
        $text = ai_call($content, 900, $system);
        ai_kv_set('nasons-spent-' . date('Y-m'), (string) (nas_spent() + max(0, ai_spent() - $before)));
        json_out(['text' => $text]);
    } catch (Throwable $e) { json_out(['error' => 'unavailable', 'msg' => $e->getMessage()], 503); }
}
json_out(['error' => 'unknown action'], 404);

<?php
/* Nasons Farm Fresh platform preview (smrgraphics.co.uk/nasons): the live AI chat for the retail app and the trade portal.
   Uses the owner's Claude key through demo-lib/ai.php (key saved in SMR Admin → Proofs ⚙, shared monthly cap).
   The key never reaches the browser. The system prompt is kept here (persona-<mode>.md beside this file if present),
   so the endpoint can't be used as a general free AI. Limits: 40 messages/hour per visitor, own Nasons cap per month.
   ?a=ping (GET) = is the AI set up (spends nothing). ?a=chat (POST JSON {mode, messages:[{role,text}], context, ctxStatic?, images?:[one data: URL ≤1600px JPEG of a shopping list]}).

   Budget (17 Dec 2026, owner-agreed for real customers): NAS_CAP = $38 a month for Nasons (the shared cap in SMR Admin → Proofs ⚙
   must be at least this plus the other tools, or the shared cap stops it first). Cost per message is kept down by:
   - prompt caching (demo-lib/ai.php system parts with 'cache'): the fixed rules + persona are one cached system block, and the
     catalogue/dishes/kitchen guides (ctxStatic, the same for every message of a visitor) a second cached block, so follow-up
     messages within ~5 minutes re-read them at 0.1× the input price. Only the small changing part (basket, account, delivery
     countdown: `context`) and the conversation go in the uncached user message. The recipe helper caches its instructions +
     catalogue the same way (language and servings moved into the user message so the cached prefix doesn't change).
   - older turns of the conversation trimmed to 600 characters each (the last two stay up to 2000).
   Per-visitor limits are unchanged: chat 40/hour, recipe 30/hour (owner exempt). */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
security_headers(false);
header('X-Robots-Tag: noindex, nofollow');
require_once dirname(__DIR__) . '/demo-lib/ai.php';

const NAS_CAP = 38.0;  // $ per month for Nasons (raised from $5 on 17 Dec 2026), inside the shared ai.php cap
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
    $msgs = array_values(array_slice((array) ($in['messages'] ?? []), -12));
    $talk = ''; $nm = count($msgs);
    foreach ($msgs as $i => $m) {
        $who = (($m['role'] ?? '') === 'assistant') ? 'Nasons' : 'Customer';
        $t = mb_substr(trim((string) ($m['text'] ?? '')), 0, $i >= $nm - 2 ? 2000 : 600);   // older turns trimmed
        if ($t !== '') $talk .= $who . ': ' . $t . "\n";
    }
    if ($talk === '') json_out(['error' => 'empty'], 400);
    $stat = mb_substr(trim((string) ($in['ctxStatic'] ?? '')), 0, 22000);   // catalogue etc: same every message → cached
    $ctx = mb_substr(trim((string) ($in['context'] ?? '')), 0, $stat !== '' ? 8000 : 24000);

    $pf = __DIR__ . '/persona-' . $mode . '.md';
    $persona = is_file($pf) ? (string) file_get_contents($pf) : '';
    $system = "You are the live chat assistant for Nasons Farm Fresh, a halal butcher and halal meat wholesaler in Luton since 1985 "
        . "(97–105 Wingate Road, LU4 8PZ; phone 01582 455922; WhatsApp 07481 770435). This is the "
        . ($mode === 'trade' ? 'trade portal for takeaways, restaurants and caterers' : 'customer app for families ordering for collection or delivery')
        . ". Prices in this preview are demo prices.\n"
        . "Rules: only help with Nasons products, orders, cuts, recipes, delivery, collection, payment and the account. Politely decline anything else. "
        . "Reply in the customer's language and script, matching how they write (Roman Urdu, Banglish, mixed English is fine). Understand bad spelling and typos; "
        . "if unsure, ask 'did you mean…?' with one or two options. Sound like a friendly, professional person, short replies, a few emojis at most. "
        . "Put key facts in **bold**: prices, quantities, weights, times, cut-offs, totals. Never invent prices, stock or allergens: use only the context given (catalogue and context right now); "
        . "if it isn't there, say you'll check and offer WhatsApp or a support ticket. Never promise interest charges or credit; pay in 3 is interest-free through Klarna or Clearpay. "
        . "To suggest products, add a line at the end: PRODUCTS: id1, id2 (ids from the context). To add to basket, add: ADD: id x qty.\n"
        . ($persona !== '' ? "\n" . $persona . "\n" : '');
    $sys = [['text' => $system, 'cache' => true]];
    if ($stat !== '') $sys[] = ['text' => "Catalogue and reference (same for the whole chat):\n" . $stat, 'cache' => true];
    $now = $ctx !== '' ? "Context right now (" . ($stat !== '' ? 'basket, account, delivery' : 'catalogue, basket, account') . "):\n" . $ctx . "\n\n" : '';

    $before = ai_spent();
    try {
        $content = [];
        foreach (array_slice((array) ($in['images'] ?? []), 0, 1) as $img) {   // photo of a shopping list (one per message)
            if (!is_string($img) || strlen($img) > 2500000 || !preg_match('#^data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$#', $img, $m)) continue;
            $content[] = ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => $m[1], 'data' => $m[2]]];
        }
        $ask = $content ? "The customer sent a photo of a shopping list. Read every line (handwriting, any language, typos), match each item to the catalogue, "
            . "say which you matched and ask about any you couldn't read or don't stock. End with ADD lines for the matches.\n" : '';
        $content[] = ['type' => 'text', 'text' => $now . $ask . "Conversation so far:\n" . $talk . "\nWrite Nasons' next reply."];
        $text = ai_call($content, 900, $sys);
        ai_kv_set('nasons-spent-' . date('Y-m'), (string) (nas_spent() + max(0, ai_spent() - $before)));
        json_out(['text' => $text]);
    } catch (Throwable $e) { json_out(['error' => 'unavailable', 'msg' => $e->getMessage()], 503); }
}

if ($a === 'recipe') {
    // Cook page: any dish, any spelling/language, servings, budget, "I've got these ingredients". Returns JSON.
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !same_origin()) json_out(['error' => 'POST only'], 405);
    $own = (bool) admin_token();
    if (!$own) { if (too_many('nasrc:' . $ip, 30, 3600)) json_out(['error' => 'rate_limited'], 429); note_fail('nasrc:' . $ip); }
    if (nas_spent() >= NAS_CAP) json_out(['error' => 'cap'], 503);
    $in = json_decode((string) file_get_contents('php://input'), true) ?: [];
    $ask = mb_substr(trim((string) ($in['ask'] ?? '')), 0, 600);
    if ($ask === '') json_out(['error' => 'empty'], 400);
    $serves = max(1, min(200, (int) ($in['serves'] ?? 4)));
    $mode = ($in['mode'] ?? '') === 'trade' ? 'trade' : 'retail';
    $cat = mb_substr(trim((string) ($in['catalogue'] ?? '')), 0, 20000);
    $lang = mb_substr(trim((string) ($in['lang'] ?? 'en')), 0, 20);
    $system = "You are the recipe helper for Nasons Farm Fresh, a halal butcher and wholesaler in Luton. Understand any dish name in any spelling or language "
        . "(pilau/pulao/pillau, biryani/biriyani, karahi/karai, qeema/keema, Roman Urdu, Bengali, etc.), and requests like 'I've got chicken, rice and onions, what can I make?', "
        . "'cheap dinner for 6', 'something fancy for guests'. Everything must be halal. Reply in the language code given with the request (English if 'en').\n"
        . "Use ONLY products from the Nasons catalogue below for the 'nasons' list (by id). Everything else (oil, spices, onions, rice if not listed, etc.) goes in 'also' as things the customer needs; "
        . "never imply Nasons sells them. If the dish needs something Nasons doesn't stock (e.g. lamb), say so briefly in 'note' and adapt the recipe to what Nasons does stock (e.g. chicken), "
        . "or suggest a clever alternative. Scale every quantity to the servings given with the request. Keep steps short and clear. Give a short, exciting one-line pitch.\n"
        . "Return ONLY JSON: {\"title\":\"\",\"pitch\":\"\",\"note\":\"\",\"serves\":n,\"time\":\"\",\"budget\":\"approx cost of the Nasons items in £\",\"nasons\":[{\"id\":\"\",\"qty\":\"e.g. 1.2kg\",\"why\":\"one line\"}],"
        . "\"also\":[{\"item\":\"\",\"qty\":\"\"}],\"steps\":[\"\"],\"tips\":[\"\"],\"alternatives\":[{\"title\":\"\",\"why\":\"\"}]}\n"
        . "Catalogue (id | name | pack | price):\n" . $cat;
    $before = ai_spent();
    try {
        $text = ai_call([['type' => 'text', 'text' => 'Request: ' . $ask . "\nServes: " . $serves . "\nLanguage code: " . $lang]], 1400, [['text' => $system, 'cache' => true]]);
        ai_kv_set('nasons-spent-' . date('Y-m'), (string) (nas_spent() + max(0, ai_spent() - $before)));
        if (preg_match('/\{.*\}/s', $text, $m)) { $j = json_decode($m[0], true); if (is_array($j)) json_out(['recipe' => $j]); }
        json_out(['error' => 'bad_reply'], 502);
    } catch (Throwable $e) { json_out(['error' => 'unavailable', 'msg' => $e->getMessage()], 503); }
}
json_out(['error' => 'unknown action'], 404);

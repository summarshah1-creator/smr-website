<?php
/* SMR AI Edge: Learning Lab (server side). Owner only, inside SMR Admin.
   - Settings, keys (encrypted with mail_encrypt), monthly cap and spend split (its own, separate from SMR Create).
   - Research: one job per source strand, twice a day, from cron (demo-admin/cron.php → ll_tick). Each strand runs on its own
     with its own time stamp, so adding strands never slows the others. Nothing paid runs until he switches Research on.
   - Pipeline: fetch → dedupe → score (Claude Haiku) → verify prices on the maker's own page → write cards + video scripts
     (Claude Sonnet on Full/Standard, Haiku on Lean) → content check (no bait, no unverified money) → daily drop.
   - Laptop bridge: inbox for the weekly Claude-in-Chrome social read, and a to-do queue it can answer (key-protected).
   - Voice (ElevenLabs / Gemini TTS), music (Lyria), pictures (Nano Banana 3), AI hero clips: hooks, OFF until he approves.
   Rules: honest headlines only (see LL_BAIT), every price from the maker's own page or tagged unverified. */
if (!defined('SMR_DEMO')) { http_response_code(404); exit; }
require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/mail.php';

const LL_GBP = 0.79;                     // US$ → £ (shown as "about")
const LL_HAIKU = 'claude-haiku-5-5';     // $0.10 in / $0.50 out per million tokens
const LL_SONNET = 'claude-sonnet-5-5';   // $2 in / $10 out per million tokens
const LL_PRICE = [LL_HAIKU => [0.10, 0.50], LL_SONNET => [2.0, 10.0]];
const LL_EL_PER_1K = 0.08;               // ElevenLabs API, US$ per 1,000 characters (check his plan tier)
const LL_GTTS_PER_1K = 0.015;            // Gemini Flash TTS, about US$ per 1,000 characters
/* Model ids for the optional paid hooks. Confirm each id against Google's model list before switching the hook on. */
const LL_GEMINI_TTS = 'gemini-3.8-flash-tts';
const LL_LYRIA = 'lyria-3.5';
const LL_NB3 = 'gemini-3.5-flash-image';
const LL_OMNI = 'gemini-omni-1.2-flash';
const LL_PRESETS = ['lean' => 10, 'standard' => 25, 'full' => 40];

/* Source strands. type: rss | json-fal | hf | hn | gh | yt | diff. conf: what a finding from here counts as. */
const LL_STRANDS = [
    'claude-changelog' => ['rss', 'https://claude.com/changelog/rss.xml', 'Claude changelog', 'official', 'Coding'],
    'openai-notes' => ['rss', 'https://help.openai.com/en/articles/6825453-chatgpt-release-notes.rss', 'OpenAI release notes', 'official', 'Coding'],
    'fal-models' => ['json-fal', 'https://api.fal.ai/v1/models?sort=recent', 'fal new models', 'official', 'Video'],
    'hf-trending' => ['hf', 'https://huggingface.co/api/models?sort=trendingScore&limit=20', 'Hugging Face trending', 'leaderboard', 'Coding'],
    'hf-blog' => ['rss', 'https://huggingface.co/blog/feed.xml', 'Hugging Face blog', 'official', 'Coding'],
    'latent-space' => ['rss', 'https://www.latent.space/feed', 'Latent Space / AINews', 'leaderboard', 'Coding'],
    'simon-willison' => ['rss', 'https://simonwillison.net/atom/everything/', 'Simon Willison', 'leaderboard', 'Coding'],
    'bens-bites' => ['rss', 'https://www.bensbites.com/feed', "Ben's Bites", 'leaderboard', 'Money'],
    'product-hunt' => ['rss', 'https://www.producthunt.com/feed', 'Product Hunt launches', 'leaderboard', 'Money'],
    'hn-ai' => ['hn', 'https://hn.algolia.com/api/v1/search_by_date?tags=story&numericFilters=points>80&query=AI', 'Hacker News', 'leaderboard', 'Coding'],
    'gh-trending' => ['gh', 'https://api.github.com/search/repositories?sort=stars&order=desc&q=topic:ai+created:>{WEEK}', 'GitHub trending', 'leaderboard', 'Coding'],
    'yt-google' => ['yt', 'https://www.youtube.com/feeds/videos.xml?channel_id=UC_x5XG1OV2P6uZZ5FSM9Ttw', 'Google for Developers (YouTube)', 'official', 'Video'],
    'gemini-changelog' => ['diff', 'https://ai.google.dev/gemini-api/docs/changelog', 'Gemini API changelog', 'official', 'Images'],
    'gemini-pricing' => ['diff', 'https://ai.google.dev/gemini-api/docs/pricing', 'Gemini API pricing', 'official', 'Prices'],
    'elevenlabs-changelog' => ['diff', 'https://elevenlabs.io/docs/changelog', 'ElevenLabs changelog', 'official', 'Voice'],
    'byteplus-pricing' => ['diff', 'https://docs.byteplus.com/en/docs/ModelArk/1544106', 'BytePlus ModelArk pricing', 'official', 'Prices'],
    'kling-pricing' => ['diff', 'https://klingai.com/global/dev/pricing', 'Kling API pricing', 'official', 'Prices'],
    'recraft-pricing' => ['diff', 'https://www.recraft.ai/pricing', 'Recraft pricing', 'official', 'Prices'],
    'ideogram-pricing' => ['diff', 'https://ideogram.ai/features/api-pricing', 'Ideogram API pricing', 'official', 'Prices'],
    'mureka-pricing' => ['diff', 'https://platform.mureka.ai/pricing', 'Mureka API pricing', 'official', 'Prices'],
    'arena' => ['diff', 'https://lmarena.ai/leaderboard', 'Arena leaderboard', 'leaderboard', 'Images'],
    'aa-image' => ['diff', 'https://artificialanalysis.ai/text-to-image', 'Artificial Analysis (images)', 'leaderboard', 'Images'],
    'aa-video' => ['diff', 'https://artificialanalysis.ai/text-to-video', 'Artificial Analysis (video)', 'leaderboard', 'Video'],
    'aa-speech' => ['diff', 'https://artificialanalysis.ai/text-to-speech', 'Artificial Analysis (speech)', 'leaderboard', 'Voice'],
];
/* Maker pricing pages used to verify a price before it's posted (vendor word in the item → page). */
const LL_MAKER_PAGES = [
    'gemini' => 'https://ai.google.dev/gemini-api/docs/pricing', 'nano banana' => 'https://ai.google.dev/gemini-api/docs/pricing', 'lyria' => 'https://ai.google.dev/gemini-api/docs/pricing',
    'veo' => 'https://ai.google.dev/gemini-api/docs/pricing', 'omni' => 'https://ai.google.dev/gemini-api/docs/pricing',
    'claude' => 'https://docs.claude.com/en/docs/about-claude/pricing', 'anthropic' => 'https://docs.claude.com/en/docs/about-claude/pricing',
    'elevenlabs' => 'https://elevenlabs.io/pricing/api', 'seedance' => 'https://docs.byteplus.com/en/docs/ModelArk/1544106', 'byteplus' => 'https://docs.byteplus.com/en/docs/ModelArk/1544106',
    'kling' => 'https://klingai.com/global/dev/pricing', 'recraft' => 'https://www.recraft.ai/pricing', 'ideogram' => 'https://ideogram.ai/features/api-pricing',
    'mureka' => 'https://platform.mureka.ai/pricing', 'openai' => 'https://openai.com/api/pricing', 'fal' => 'https://fal.ai/pricing',
];
/* What SMR runs today (for "what you use vs the new option"); keep in step with SMR Create / Toolkit / Proofs settings. */
const LL_SMR_USES = ['SMR Create pictures' => 'Nano Banana 2 (gemini-3.1-flash-image) and Nano Banana Pro', 'SMR Create video' => 'Gemini Omni Flash', 'Proofs / Toolkit / Hub writing' => 'Claude Haiku 5.5', 'Learning Lab writing' => 'Claude Sonnet 5.5', 'Voice' => 'ElevenLabs'];
/* What Summar already has to sell with (owner 12 Dec: every item and the weekly roundup look for money in it for HIM, built on
   these). Keep in step with his projects (Claude doc "SMR: everything I'm working on"). Facts only, no figures. */
const LL_SMR_ASSETS = [
    'tools' => 'Claude Ultra (chat, Claude Code, background agents, artifacts, Claude in Chrome on his laptop); Gemini key (Nano Banana pictures, Gemini Omni video, Lyria music); ElevenLabs voice; SMR Create (his private picture/video studio); SMR Admin (jobs, Stripe payments, invoices, proofs, leads, chats, push); SMR Toolkit (free business tools, sign-ups become leads); demo showroom with PIN links; SiteGround hosting; GitHub auto-deploy',
    'skills' => 'builds a branded ordering app or website in a day or two from his templates; graphic design, print buying (instantprint, Solopress etc. at about 20% markup); promo and story videos; music production; games; logo work; fast, works by voice from his phone',
    'products' => 'NurTab halal kids tablet (pre-orders live, nur-tab.com); Amanah Studio personalised Muslim storybooks; SMR Direct ordering platform; SMR print shop + supplier network; Luton Community Hub; MySirat Muslim app; Flappy Kabootar + Jummah Dash games; Kaya Matchday Studio; SMR Player; Learning Lab',
    'clients' => 'takeaways and cafés (Kaya Lounge, Smash N Wings which he owns, Phillyz, Bombay Pizza, Mr Chkn, Grill House…), Leagrave Road car dealers, FR Packaging, Gatsby Law, Inspire FM, Luton schools, mosques and charities (FOBE, Discover Islam, Luton Foodbank, NGS, Mission Salaam)',
    'reach' => 'Luton and Bedfordshire businesses; Muslim families and mosques in the UK; Halal Shopping Expo vendors and visitors; Instagram @smrdigitaluk, @smr.graphics, @smr.plates, @nurtabkids, @the.sirat; community and youth-work network; Inspire FM radio audience',
    'aims' => 'monthly recurring income (target ~100 clients on a flat monthly fee), ~$1M turnover within a year, products that keep earning while AI cheapens one-off work, keep 100% ownership',
];
/* Honesty check (owner 12 Dec, loosened): punchy, attention-grabbing wording is fine when the item matters and it helps him grasp it
   ("Your video bill just halved"). What is blocked: deception. Curiosity gaps that hold back the point, fake urgency, FOMO,
   watch-time tricks, promises nobody can keep. Claims themselves (money, "halved", "3×", "40% cheaper") are checked against the facts
   in ll_claim_problems, so a punchy line only gets through if it is true. */
const LL_BAIT = '/\b(you won\'?t believe|you\'?ll never guess|nobody (is )?talking( about)?|before it\'?s too late|don\'?t miss (out|this)|last chance|act now|hurry|limited time|wait (for it|till the end|until the end)|watch (until|till|to) the end|stick around|guaranteed|what happens next|the (real |one )?reason (why )?will|find out (what|why|how)|they don\'?t want you to know|secret (trick|hack|they))\b/i';

/* ---------- storage ---------- */
function ll_db(): PDO {
    static $done = false; $p = db();
    if ($done) return $p; $done = true;
    $p->exec('CREATE TABLE IF NOT EXISTS learn_kv (k TEXT PRIMARY KEY, v TEXT)');
    $p->exec('CREATE TABLE IF NOT EXISTS learn_items (id TEXT PRIMARY KEY, strand TEXT, url TEXT, hash TEXT, title TEXT, raw TEXT, data TEXT, tag TEXT, cat TEXT,
        score REAL, conf TEXT, status TEXT, day TEXT, created INTEGER, updated INTEGER)');
    $p->exec('CREATE INDEX IF NOT EXISTS learn_items_hash ON learn_items (hash)');
    $p->exec('CREATE TABLE IF NOT EXISTS learn_videos (id TEXT PRIMARY KEY, item_id TEXT, data TEXT, style TEXT, voice TEXT, cost_pence REAL, audio TEXT,
        assets TEXT, day TEXT, created INTEGER, seen INTEGER)');
    $p->exec('CREATE TABLE IF NOT EXISTS learn_playbook (id TEXT PRIMARY KEY, data TEXT, updated INTEGER)');
    $p->exec('CREATE TABLE IF NOT EXISTS learn_costs (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, month TEXT, kind TEXT, usd REAL, note TEXT, ref TEXT)');
    $p->exec('CREATE TABLE IF NOT EXISTS learn_sources (id TEXT PRIMARY KEY, url TEXT, label TEXT, strand TEXT, kind TEXT, good INTEGER DEFAULT 0, junk INTEGER DEFAULT 0,
        promoted INTEGER DEFAULT 0, added INTEGER, last INTEGER)');
    $p->exec('CREATE TABLE IF NOT EXISTS learn_queue (id TEXT PRIMARY KEY, item_id TEXT, ask TEXT, status TEXT, answer TEXT, created INTEGER, done INTEGER)');
    $p->exec('CREATE TABLE IF NOT EXISTS learn_inbox (id TEXT PRIMARY KEY, week TEXT, data TEXT, created INTEGER)');
    $p->exec('CREATE TABLE IF NOT EXISTS learn_cache (k TEXT PRIMARY KEY, v TEXT, at INTEGER)');
    $p->exec('CREATE TABLE IF NOT EXISTS learn_metaphors (id TEXT PRIMARY KEY, idea TEXT, metaphor TEXT, used TEXT, added INTEGER)');
    $p->exec('CREATE TABLE IF NOT EXISTS learn_assets (id TEXT PRIMARY KEY, type TEXT, data TEXT, used INTEGER DEFAULT 0, added INTEGER)');
    /* price history: every checked price with its date and source, so "it used to cost" is real data */
    $p->exec('CREATE TABLE IF NOT EXISTS learn_prices (id INTEGER PRIMARY KEY AUTOINCREMENT, product TEXT, provider TEXT, unit TEXT, usd REAL, quality TEXT, speed TEXT, limits TEXT,
        seen TEXT, source TEXT, url TEXT, note TEXT, UNIQUE(product, provider, unit, usd, seen))');
    $p->exec('CREATE TABLE IF NOT EXISTS learn_log (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, what TEXT)');
    return $p;
}
function ll_kv(string $k, string $d = ''): string { $s = ll_db()->prepare('SELECT v FROM learn_kv WHERE k = ?'); $s->execute([$k]); $v = $s->fetchColumn(); return $v === false ? $d : (string) $v; }
function ll_set(string $k, string $v): void { ll_db()->prepare('INSERT OR REPLACE INTO learn_kv (k, v) VALUES (?, ?)')->execute([$k, $v]); }
function ll_log(string $w): void { try { ll_db()->prepare('INSERT INTO learn_log (at, what) VALUES (?, ?)')->execute([time(), mb_substr($w, 0, 500)]); ll_db()->exec('DELETE FROM learn_log WHERE id < (SELECT MAX(id) - 400 FROM learn_log)'); } catch (Throwable $e) {} }
function ll_dir(string $sub = ''): string { $d = private_dir() . '/learn' . ($sub !== '' ? '/' . $sub : ''); if (!is_dir($d)) mkdir($d, 0700, true); return $d; }

/* ---------- settings + keys ---------- */
const LL_DEFAULTS = ['preset' => 'full', 'cap' => 40, 'drop' => '08:00', 'weekends' => true, 'evening' => false, 'research' => false, 'voice' => false,
    'pictures' => false, 'aivideo' => false, 'notify' => false, 'levels' => false, 'voiceId' => ''];
function ll_cfg(): array { $c = json_decode(ll_kv('cfg', '{}'), true) ?: []; return array_merge(LL_DEFAULTS, $c); }
function ll_cfg_save(array $in): array {
    $c = ll_cfg();
    foreach (LL_DEFAULTS as $k => $d) if (array_key_exists($k, $in)) $c[$k] = is_bool($d) ? (bool) $in[$k] : (is_int($d) ? max(1, min(500, (int) $in[$k])) : mb_substr(trim((string) $in[$k]), 0, 80));
    if (!isset(LL_PRESETS[$c['preset']])) $c['preset'] = 'full';
    if (!preg_match('/^\d{2}:\d{2}$/', $c['drop'])) $c['drop'] = '08:00';
    ll_set('cfg', json_encode($c));
    return $c;
}
function ll_key(string $k): string {
    $e = ll_kv('key_' . $k);
    if ($e !== '') return mail_decrypt($e);
    if ($k === 'claude' && function_exists('ai_key')) return ai_key();              // falls back to the SMR Admin AI key (Proofs ⚙)
    if ($k === 'gemini') { try { $s = db()->query("SELECT v FROM cr_kv WHERE k = 'key'"); $v = $s ? $s->fetchColumn() : ''; if ($v) return mail_decrypt((string) $v); } catch (Throwable $e) {} } // SMR Create's key
    return '';
}
function ll_key_save(string $k, string $v): void {
    if (!in_array($k, ['claude', 'gemini', 'eleven', 'youtube'], true)) return;
    $v = trim($v); if ($v === '') return;
    if (strlen($v) < 16 || strlen($v) > 400 || preg_match('/\s/', $v)) throw new RuntimeException('That ' . $k . ' key doesn\'t look right. Copy the whole key and paste it again.');
    if ($k === 'claude' && str_starts_with($v, 'sk-ant-usr-')) throw new RuntimeException('That\'s a Claude account token, not an API key. Make an API key in the Claude Console.');
    ll_set('key_' . $k, mail_encrypt($v));
}
function ll_key_hint(string $k): string { $e = ll_kv('key_' . $k); if ($e === '') return ''; $v = mail_decrypt($e); return substr($v, 0, 6) . '…' . substr($v, -4); }

/* ---------- spend (£, per month, by kind) ---------- */
function ll_month(): string { return date('Y-m'); }
function ll_spent(): array {
    $s = ll_db()->prepare('SELECT kind, SUM(usd) u FROM learn_costs WHERE month = ? GROUP BY kind'); $s->execute([ll_month()]);
    $o = ['research' => 0, 'scripts' => 0, 'voice' => 0, 'music' => 0, 'pictures' => 0, 'video' => 0];
    foreach ($s->fetchAll() as $r) $o[$r['kind']] = round((float) $r['u'] * LL_GBP, 2);
    return $o;
}
function ll_spent_total(): float { return array_sum(ll_spent()); }
function ll_can_spend(float $usd): bool { return ll_spent_total() + $usd * LL_GBP <= (float) ll_cfg()['cap']; }
function ll_cost(string $kind, float $usd, string $note, string $ref = ''): void {
    ll_db()->prepare('INSERT INTO learn_costs (at, month, kind, usd, note, ref) VALUES (?,?,?,?,?,?)')->execute([time(), ll_month(), $kind, $usd, mb_substr($note, 0, 200), $ref]);
}

/* ---------- HTTP ---------- */
function ll_get(string $url, int $timeout = 15, array $hdr = []): array {
    $c = curl_init($url);
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 4, CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 6,
        CURLOPT_USERAGENT => 'SMR-LearningLab/1.0 (+https://smrgraphics.co.uk; owner research, polite, twice a day)', CURLOPT_HTTPHEADER => $hdr, CURLOPT_ENCODING => '']);
    $b = curl_exec($c); $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE); curl_close($c);
    return [$code, $b === false ? '' : (string) $b];
}
function ll_text(string $html): string {
    $html = preg_replace('#<(script|style|noscript|svg)\b.*?</\1>#is', ' ', $html);
    $t = html_entity_decode(strip_tags(preg_replace('#<(br|/p|/div|/li|/h\d|/tr)[^>]*>#i', "\n", $html)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    return trim(preg_replace("/[ \t]+/", ' ', preg_replace("/\n\s*\n+/", "\n", $t)));
}

/* ---------- Claude (cost counted in the spend log) ---------- */
function ll_claude(string $model, string $prompt, int $max, string $kind, string $system = ''): string {
    $key = ll_key('claude');
    if ($key === '') throw new RuntimeException('Add your Claude API key in Learning Lab Settings.');
    [$pin, $pout] = LL_PRICE[$model];
    $est = (strlen($prompt) / 4 * $pin + $max * $pout) / 1e6;
    if (!ll_can_spend($est)) throw new RuntimeException('Learning Lab has reached this month\'s cap (£' . ll_cfg()['cap'] . ').');
    $body = ['model' => $model, 'max_tokens' => $max, 'messages' => [['role' => 'user', 'content' => $prompt]]];
    if ($system !== '') $body['system'] = $system;
    $c = curl_init('https://api.anthropic.com/v1/messages');
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 90, CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($body),
        CURLOPT_HTTPHEADER => ['x-api-key: ' . $key, 'anthropic-version: 2023-06-01', 'content-type: application/json']]);
    $res = curl_exec($c); $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE); curl_close($c);
    $j = json_decode((string) $res, true) ?: [];
    if ($code !== 200) throw new RuntimeException('Claude: ' . (string) ($j['error']['message'] ?? 'no answer (' . $code . ')'));
    $u = $j['usage'] ?? [];
    ll_cost($kind, ((int) ($u['input_tokens'] ?? 0) * $pin + (int) ($u['output_tokens'] ?? 0) * $pout) / 1e6, $model . ' ' . $kind);
    $t = ''; foreach ($j['content'] ?? [] as $b) if (($b['type'] ?? '') === 'text') $t .= $b['text'];
    return $t;
}
function ll_json(string $raw): ?array { if (preg_match('/[\[{].*[\]}]/s', $raw, $m)) { $j = json_decode($m[0], true); if (is_array($j)) return $j; } return null; }
function ll_writer_model(): string { return ll_cfg()['preset'] === 'lean' ? LL_HAIKU : LL_SONNET; }

/* ---------- strands: fetch → candidates ---------- */
function ll_strands(): array {
    $s = LL_STRANDS;
    foreach (ll_db()->query('SELECT * FROM learn_sources WHERE promoted = 1')->fetchAll() as $r) $s['src-' . $r['id']] = [$r['kind'] ?: 'rss', $r['url'], $r['label'], 'leaderboard', 'Coding'];
    return $s;
}
function ll_run_strand(string $id, array $st): int {
    [$type, $url, $label, $conf, $cat] = $st;
    $url = str_replace('{WEEK}', date('Y-m-d', time() - 7 * 86400), $url);
    [$code, $body] = ll_get($url, 15, $type === 'gh' ? ['Accept: application/vnd.github+json'] : []);
    if ($code !== 200 || $body === '') { ll_log("strand $id: HTTP $code"); return 0; }
    $found = [];
    if (in_array($type, ['rss', 'yt'], true)) {
        $x = @simplexml_load_string($body, 'SimpleXMLElement', LIBXML_NOCDATA | LIBXML_NONET);
        if (!$x) return 0;
        $entries = isset($x->channel->item) ? $x->channel->item : $x->entry;
        foreach ($entries as $e) {
            $link = (string) ($e->link['href'] ?? '') ?: (string) $e->link;
            $found[] = ['title' => (string) $e->title, 'url' => $link, 'text' => mb_substr(ll_text((string) ($e->description ?? $e->summary ?? $e->content ?? '')), 0, 1200),
                'date' => strtotime((string) ($e->pubDate ?? $e->published ?? $e->updated ?? '')) ?: time()];
            if (count($found) >= 12) break;
        }
    } elseif ($type === 'json-fal') {
        $j = json_decode($body, true) ?: [];
        foreach (array_slice($j['models'] ?? $j['data'] ?? $j, 0, 15) as $m) if (is_array($m))
            $found[] = ['title' => 'fal: ' . ($m['title'] ?? $m['endpoint_id'] ?? $m['id'] ?? ''), 'url' => 'https://fal.ai/models/' . ($m['endpoint_id'] ?? $m['id'] ?? ''), 'text' => (string) ($m['description'] ?? ''), 'date' => time()];
    } elseif ($type === 'hf') {
        foreach (array_slice(json_decode($body, true) ?: [], 0, 15) as $m) $found[] = ['title' => 'Trending on Hugging Face: ' . ($m['id'] ?? ''), 'url' => 'https://huggingface.co/' . ($m['id'] ?? ''), 'text' => 'Pipeline: ' . ($m['pipeline_tag'] ?? '?') . ', likes ' . ($m['likes'] ?? 0), 'date' => time()];
    } elseif ($type === 'hn') {
        foreach (array_slice((json_decode($body, true) ?: [])['hits'] ?? [], 0, 15) as $h) $found[] = ['title' => (string) $h['title'], 'url' => (string) ($h['url'] ?: 'https://news.ycombinator.com/item?id=' . $h['objectID']),
            'text' => 'Hacker News, ' . (int) $h['points'] . ' points, ' . (int) $h['num_comments'] . ' comments. Discussion: https://news.ycombinator.com/item?id=' . $h['objectID'], 'date' => (int) $h['created_at_i']];
    } elseif ($type === 'gh') {
        foreach (array_slice((json_decode($body, true) ?: [])['items'] ?? [], 0, 10) as $r) $found[] = ['title' => 'GitHub: ' . $r['full_name'], 'url' => (string) $r['html_url'], 'text' => (string) $r['description'] . ' (' . (int) $r['stargazers_count'] . ' stars)', 'date' => time()];
    } elseif ($type === 'diff') {
        $text = mb_substr(ll_text($body), 0, 60000); $h = hash('sha256', $text); $old = ll_kv('page_' . $id); $oldText = ll_kv('pagetext_' . $id);
        ll_set('page_' . $id, $h); ll_set('pagetext_' . $id, $text);
        if ($old !== '' && $old !== $h) {
            $a = array_flip(array_filter(array_map('trim', explode("\n", $oldText)))); $new = [];
            foreach (array_filter(array_map('trim', explode("\n", $text))) as $line) if (!isset($a[$line]) && mb_strlen($line) > 6) $new[] = $line;
            if ($new) $found[] = ['title' => $label . ' changed', 'url' => $url, 'text' => "New or changed lines:\n" . mb_substr(implode("\n", array_slice($new, 0, 40)), 0, 3000), 'date' => time(), 'diff' => 1];
        }
    }
    $n = 0;
    foreach ($found as $f) {
        if ($f['title'] === '' || $f['url'] === '' || ($f['date'] && $f['date'] < time() - 10 * 86400)) continue;
        $hash = hash('sha256', strtolower(preg_replace('#[?\#].*$#', '', $f['url'])) . (!empty($f['diff']) ? date('Y-m-d') : ''));
        $s = ll_db()->prepare('SELECT 1 FROM learn_items WHERE hash = ?'); $s->execute([$hash]);
        if ($s->fetchColumn()) continue;
        ll_db()->prepare('INSERT INTO learn_items (id, strand, url, hash, title, raw, data, tag, cat, score, conf, status, day, created, updated) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
            ->execute([substr($hash, 0, 16), $id, $f['url'], $hash, mb_substr($f['title'], 0, 300), json_encode($f), '{}', '', $cat, 0, $conf, 'raw', '', time(), time()]);
        $n++;
        ll_note_links($f['text'] ?? '', $id);
    }
    return $n;
}
/* Discovery: links seen in findings become candidate sources; good ones get promoted to strands, junk dropped. */
function ll_note_links(string $text, string $from): void {
    if (!preg_match_all('#https?://([a-z0-9.-]+\.[a-z]{2,})/[^\s)"\'<>]*#i', $text, $m)) return;
    foreach (array_unique($m[1]) as $host) {
        $host = strtolower(preg_replace('/^www\./', '', $host));
        if (preg_match('/(google|youtube|twitter|x\.com|reddit|facebook|instagram|tiktok|linkedin|ycombinator|github\.com)/', $host)) continue;
        ll_db()->prepare('INSERT OR IGNORE INTO learn_sources (id, url, label, strand, kind, added, last) VALUES (?,?,?,?,?,?,?)')->execute([$host, 'https://' . $host . '/feed', $host, $from, 'rss', time(), 0]);
    }
}
function ll_source_feedback(string $strand, bool $good): void {
    if (!str_starts_with($strand, 'src-')) return;
    $id = substr($strand, 4);
    ll_db()->prepare('UPDATE learn_sources SET ' . ($good ? 'good = good + 1' : 'junk = junk + 1') . ' WHERE id = ?')->execute([$id]);
    ll_db()->exec('UPDATE learn_sources SET promoted = 1 WHERE good >= 3 AND good > junk * 2');
    ll_db()->exec('UPDATE learn_sources SET promoted = 0 WHERE junk >= 5 AND junk > good * 2');
}

/* ---------- score (cheap model) ---------- */
function ll_score_batch(): int {
    $rows = ll_db()->query("SELECT * FROM learn_items WHERE status = 'raw' ORDER BY created DESC LIMIT 25")->fetchAll();
    if (!$rows) return 0;
    $list = [];
    foreach ($rows as $r) { $f = json_decode($r['raw'], true) ?: []; $list[] = ['id' => $r['id'], 'title' => $r['title'], 'from' => $r['strand'], 'text' => mb_substr($f['text'] ?? '', 0, 600)]; }
    $p = "You filter AI news for Summar, who runs SMR Studios in Luton: ordering apps and websites for takeaways, charity/mosque/school sites, graphics and print, social media marketing, promo videos, games. He builds with Claude, Claude Code and direct APIs (Gemini/Nano Banana, Gemini Omni video, Lyria, ElevenLabs). He wants to save money on AI and make money with it. What he already has: " . json_encode(LL_SMR_ASSETS, JSON_UNESCAPED_UNICODE) . "\n"
        . "Score each item 0-10 for how useful it is to HIM this week (new model he'd use, price change on something he uses, new capability for his services, a real money method, a commercial opportunity he could sell or productise with what he already has (a new service for his clients, a product, a partner/affiliate/reseller programme, an early free trial or launch deal, a market he can reach), a warning that affects him). Hype, funding news, research with no product, and courses score 0-3.\n"
        . "Answer JSON only: [{\"id\":\"…\",\"score\":0-10,\"tag\":\"model|price|capability|method|money|opportunity|warning\",\"cat\":\"Images|Video|Voice|Music|Coding|Prices|Money\",\"minor\":true|false}]\n\n" . json_encode($list, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $j = ll_json(ll_claude(LL_HAIKU, $p, 1500, 'research')) ?: [];
    $by = []; foreach ($j as $x) if (isset($x['id'])) $by[$x['id']] = $x;
    foreach ($rows as $r) {
        $x = $by[$r['id']] ?? ['score' => 0];
        $keep = (float) $x['score'] >= 6;
        ll_db()->prepare('UPDATE learn_items SET score = ?, tag = ?, cat = ?, status = ?, updated = ? WHERE id = ?')
            ->execute([(float) $x['score'], (string) ($x['tag'] ?? 'method'), (string) ($x['cat'] ?? $r['cat']), $keep ? 'kept' : 'skip', time(), $r['id']]);
        ll_source_feedback($r['strand'], $keep);
    }
    return count($rows);
}

/* ---------- verify prices on the maker's own page ---------- */
function ll_verify(string $text): array {
    $low = strtolower($text); $page = '';
    foreach (LL_MAKER_PAGES as $w => $u) if (str_contains($low, $w)) { $page = $u; break; }
    preg_match_all('/\$\s?(\d+(?:\.\d+)?)/', $text, $m);
    $prices = array_unique($m[1]);
    if (!$prices) return ['conf' => null, 'page' => $page, 'ok' => [], 'missing' => []];
    if ($page === '') return ['conf' => 'rumour', 'page' => '', 'ok' => [], 'missing' => $prices];
    $ck = 'maker_' . md5($page); $cached = json_decode(ll_kv($ck, '{}'), true) ?: [];
    if (($cached['at'] ?? 0) < time() - 6 * 3600) { [$code, $b] = ll_get($page, 15); $cached = ['at' => time(), 'text' => $code === 200 ? mb_substr(ll_text($b), 0, 120000) : '']; ll_set($ck, json_encode($cached)); }
    $ok = []; $miss = [];
    foreach ($prices as $p) { $re = '/\$\s?' . preg_quote(rtrim(rtrim($p, '0'), '.'), '/') . '0*\b/'; if ($cached['text'] !== '' && preg_match($re, $cached['text'])) $ok[] = $p; else $miss[] = $p; }
    return ['conf' => $miss ? 'rumour' : 'official', 'page' => $page, 'ok' => $ok, 'missing' => $miss, 'checked' => date('j M Y')];
}

/* ---------- content check: true claims only (punchy wording is allowed) ---------- */
function ll_copy_problems(array $card, array $facts): array {
    $bad = [];
    $all = json_encode([$card['title'] ?? '', $card['lines'] ?? [], $card['saves'] ?? '', $card['compare'] ?? null, $card['beats'] ?? [], $card['end'] ?? []], JSON_UNESCAPED_UNICODE);
    if (preg_match(LL_BAIT, $all, $m)) $bad[] = 'misleading wording (curiosity gap / fake urgency / watch-time trick): "' . $m[0] . '"';
    $title = (string) ($card['title'] ?? '');
    if (preg_match('/!{2,}|\?!/', $title)) $bad[] = 'title uses !! or ?!';
    if (preg_match('/\?\s*$|\b(here\'?s (why|what|how)|this is (why|what|how))\s*[.:…]*$/i', $title)) $bad[] = 'title withholds the point (it must state it)';
    $factText = json_encode($facts, JSON_UNESCAPED_UNICODE);
    if (preg_match_all('/[£$]\s?(\d[\d,]*(?:\.\d+)?)/u', $all, $m)) foreach (array_unique($m[1]) as $n) {
        $plain = str_replace(',', '', $n);
        if (!preg_match('/' . preg_quote($plain, '/') . '|' . preg_quote($n, '/') . '/', $factText) && !ll_derived($plain, $factText)) $bad[] = 'money figure not in the checked facts: ' . $n;
    }
    foreach (ll_claim_problems($all, $factText) as $b) $bad[] = $b;
    if (!empty($card['saves']) && empty($facts['verified']) && empty($facts['history'])) $bad[] = 'savings claim without a verified price';
    return array_values(array_unique($bad));
}
/* "halved", "doubles", "3×", "40% cheaper": true only if the source says it or two checked prices give that ratio (±10%). */
function ll_claim_problems(string $all, string $factText): array {
    $bad = []; $low = strtolower($factText);
    /* pairs that may be compared: figures in the source text / verified list with each other, and history rows of the same product or unit */
    $f = json_decode($factText, true) ?: [];
    $loose = []; preg_match_all('/\$\s?(\d+(?:\.\d+)?)/', (string) ($f['text'] ?? '') . ' ' . (string) ($f['title'] ?? ''), $m);
    foreach (array_merge($m[1], (array) ($f['verified'] ?? [])) as $x) if ((float) $x > 0) $loose[] = (float) $x;
    $pairs = [];
    foreach ($loose as $a) foreach ($loose as $b) if ($a != $b) $pairs[] = [$a, $b];
    $h = (array) ($f['history'] ?? []);
    foreach ($h as $x) foreach ($h as $y) if ($x !== $y && (float) $x['usd'] > 0 && (float) $y['usd'] > 0 && (($x['unit'] ?? '') === ($y['unit'] ?? '') || ($x['product'] ?? '') === ($y['product'] ?? ''))) $pairs[] = [(float) $x['usd'], (float) $y['usd']];
    $ratioOk = function (float $r) use ($pairs): bool {
        foreach ($pairs as [$a, $b]) if (abs($b / $a - $r) / $r < .1) return true;
        return false;
    };
    $words = ['halve' => .5, 'half the price' => .5, 'half price' => .5, 'double' => 2, 'twice' => 2, 'triple' => 3, 'quarter of the price' => .25];
    foreach ($words as $w => $r) if (preg_match('/\b' . preg_quote($w, '/') . '/i', $all) && !str_contains($low, explode(' ', $w)[0]) && !$ratioOk($r)) $bad[] = 'claim "' . $w . '" not backed by the checked facts';
    if (preg_match_all('/(\d+(?:\.\d+)?)\s?(?:×|x\b|times)/iu', $all, $mm)) foreach (array_unique($mm[1]) as $n) {
        $r = (float) $n; if ($r <= 1) continue;
        if (!preg_match('/' . preg_quote($n, '/') . '\s?(×|x\b|times)/iu', $factText) && !$ratioOk($r) && !$ratioOk(1 / $r)) $bad[] = 'claim "' . $n . '×" not backed by the checked facts';
    }
    if (preg_match_all('/(\d+(?:\.\d+)?)\s?%\s?(cheaper|less|off|lower|more|dearer|higher|up|down|saving|faster|slower)/i', $all, $pm)) foreach ($pm[1] as $k => $n) {
        $p = (float) $n / 100; $up = preg_match('/more|dearer|higher|up|slower/i', $pm[2][$k]);
        if (!str_contains($factText, $n . '%') && !$ratioOk($up ? 1 + $p : max(.0001, 1 - $p))) $bad[] = 'claim "' . $n . '% ' . $pm[2][$k] . '" not backed by the checked facts';
    }
    return $bad;
}
/* Every checked US$ figure in the facts: "$x" in text, the verified list and the usd of each price-history row. */
function ll_fact_prices(string $factText): array {
    preg_match_all('/\$\s?(\d+(?:\.\d+)?)/', $factText, $m); $v = $m[1];
    $f = json_decode($factText, true);
    if (is_array($f)) { foreach ((array) ($f['verified'] ?? []) as $x) $v[] = $x; foreach ((array) ($f['history'] ?? []) as $h) if (isset($h['usd'])) $v[] = $h['usd']; }
    return array_values(array_unique(array_filter(array_map('floatval', $v), fn($x) => $x > 0)));
}
/* ---------- price history ---------- */
function ll_price_add(array $p, string $source, string $url, ?string $seen = null): void {
    if (empty($p['product']) || !isset($p['usd']) || !is_numeric($p['usd'])) return;
    ll_db()->prepare('INSERT OR IGNORE INTO learn_prices (product, provider, unit, usd, quality, speed, limits, seen, source, url, note) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([mb_substr($p['product'], 0, 80), mb_substr((string) ($p['provider'] ?? ''), 0, 60), mb_substr((string) ($p['unit'] ?? ''), 0, 60), (float) $p['usd'],
            mb_substr((string) ($p['quality'] ?? ''), 0, 120), mb_substr((string) ($p['speed'] ?? ''), 0, 120), mb_substr((string) ($p['limits'] ?? ''), 0, 160),
            $seen ?: date('Y-m-d'), mb_substr($source, 0, 120), mb_substr($url, 0, 300), mb_substr((string) ($p['note'] ?? ''), 0, 200)]);
}
function ll_prices_seed(): void {
    if (ll_kv('prices_seeded', '') === '1') return;
    $seed = json_decode((string) @file_get_contents(dirname(__DIR__) . '/learn/seed.json'), true) ?: [];
    foreach ($seed['prices'] ?? [] as $p) ll_price_add($p, (string) ($p['source'] ?? ''), (string) ($p['url'] ?? ''), $p['seen'] ?? null);
    ll_set('prices_seeded', '1');
}
/* Past prices for anything the text mentions (by product or provider name), oldest first, each dated and sourced. */
function ll_price_history(string $text, int $max = 24): array {
    ll_prices_seed();
    $low = strtolower($text); $out = [];
    foreach (ll_db()->query('SELECT product, provider, unit, usd, quality, speed, limits, seen, source, url FROM learn_prices ORDER BY seen ASC, id ASC')->fetchAll() as $r) {
        $hit = false;
        foreach ([$r['product'], $r['provider']] as $n) { $n = strtolower(trim((string) $n)); if ($n !== '' && strlen($n) > 2 && str_contains($low, $n)) $hit = true; }
        if ($hit) $out[] = $r;
    }
    return array_slice($out, -$max);
}
/* A figure counts as checked if it's a £ conversion or a simple multiple of a verified $ figure (e.g. 100 pictures × $0.034). */
function ll_derived(string $n, string $factText): bool {
    $v = (float) $n; if ($v <= 0) return false;
    foreach (ll_fact_prices($factText) as $f) {
        foreach ([1, 8, 10, 100, 1000] as $k) foreach ([1, LL_GBP] as $r) { $x = $f * $k * $r; if (abs($x - $v) / max($v, .0001) < .04) return true; } }
    return false;
}

/* ---------- writer: card + video script for a kept item ---------- */
function ll_bank(): array {
    $b = ll_db()->query('SELECT idea, metaphor FROM learn_metaphors ORDER BY added DESC LIMIT 40')->fetchAll();
    if (!$b) { $seed = json_decode((string) @file_get_contents(dirname(__DIR__) . '/learn/seed.json'), true) ?: []; foreach ($seed['metaphors'] ?? [] as $m) $b[] = ['idea' => $m['idea'], 'metaphor' => $m['metaphor']]; }
    return $b;
}
function ll_write(array $r): ?array {
    $f = json_decode($r['raw'], true) ?: [];
    $ver = ll_verify($r['title'] . "\n" . ($f['text'] ?? ''));
    $hist = ll_price_history($r['title'] . "\n" . mb_substr($f['text'] ?? '', 0, 4000));
    $facts = ['title' => $r['title'], 'source' => $r['strand'], 'url' => $r['url'], 'text' => mb_substr($f['text'] ?? '', 0, 2500), 'verified' => $ver['ok'], 'unverified' => $ver['missing'], 'maker_page' => $ver['page'], 'checked' => date('j M Y'), 'gbp_rate' => LL_GBP,
        'history' => $hist, 'smr_uses_now' => LL_SMR_USES, 'smr_assets' => LL_SMR_ASSETS];
    $comps = 'kinetic-text {kicker,lines[],hot[],icon,size}, compare {kind:"then-now|this-that|old-new|yours-new",title,view:"bars|tag|race|table",rows[{label,value,fmt:"usd|min|sec|num",when,win,text}] | then{label,usd,when} now{label,usd,when} | lanes[{label,secs,icon,win}] | cols[],rows[{k,v[],win}], source}, price-tag-battle {title,left{label,icon,usd,win},right{…},verdict}, price-bar {title,unit,bars[{label,usd,note,win}]}, takeaway-story {title,left{label,icon,price,note},right{…,win},moral}, before-after {title,before{label,icon,big,lines[]},after{…}}, news-desk {flag,icon,headline,strap,ticker[]}, whiteboard {title,steps[{icon,text}]}, comic-panel {panels[{cap,icon,say}]}, phone-frame {title,app,steps[{text,me,tap}]}';
    /* library first: icons and components come from learn/assets/manifest.json, so new library entries are used automatically */
    $man = json_decode((string) @file_get_contents(dirname(__DIR__) . '/learn/assets/manifest.json'), true) ?: ['assets' => []];
    $icons = implode(' ', array_map(fn($a) => substr($a['id'], 5), array_filter($man['assets'], fn($a) => ($a['type'] ?? '') === 'icon')));
    $styles = ['kinetic-text', 'whiteboard', 'news-desk', 'takeaway-story', 'before-after', 'price-tag-battle', 'comic-panel', 'phone-frame'];
    $style = $styles[(int) ll_kv('style_i', '0') % count($styles)]; ll_set('style_i', (string) ((int) ll_kv('style_i', '0') + 1));
    $p = "Write one Learning Lab item for Summar (SMR Studios, Luton: takeaway ordering apps, charity/mosque/school sites, graphics & print, social media marketing, promo videos; also owns Smash N Wings takeaway, Sirat clothing, Halal Shopping Expo, Amanah Studio books). He's a visual learner with a short attention span and watches every video, so write for understanding, not clicks. British English, plain words.\n"
        . "TRUTH RULES (strict): the title and first line state the real point and its real value up front. Punchy, attention-grabbing wording is fine when the item is important and it helps him grasp it (e.g. 'Your video bill just halved'); plain wording for minor items, and say they're minor. Every claim must be true and backed by the facts below: no false or inflated claims, no 'halved'/'3×'/'%' unless the checked prices give that ratio, no curiosity gaps that hold back the point, no fake urgency or FOMO, no watch-time tricks. Money figures ONLY from 'verified' prices or 'history' rows (or simple sums of them, shown in £ at about " . LL_GBP . " per \$); anything from 'unverified' must be called 'not confirmed'. Business-idea income figures are labelled as estimates. Community views are labelled as opinion.\n"
        . "COMPARE AND CONTRAST (standard block, use wherever the facts allow, next to the metaphor): pick the most useful of: then vs now (it used to cost X on <date>, now Y; only from 'history' rows, quote their date), this vs that (other services/providers on price, quality, speed, limits), old version vs new version, and what he uses now ('smr_uses_now') vs the new option. Only checked figures; leave a cell as 'not published' rather than guess. If there's nothing honest to compare, set compare to null.\n"
        . "MONEY IN IT FOR HIM (owner 12 Dec, look hard every time): using 'smr_assets' (his tools, skills, products, clients, reach), say how he could make money from this: a service to sell to clients he already has, a product or add-on, a partner/affiliate/reseller programme, an early free trial or launch deal worth grabbing (with its real deadline if the facts give one), or a market he can reach that others can't. Join the dots between this and his existing projects. Be specific and realistic: name the client type or project, the first step he can take this week, the effort. Any income figure is an estimate, labelled 'estimate', with how you got it. No advert copy: if there's no honest money angle, set opportunity to null.\n"
        . "FACTS:\n" . json_encode($facts, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n\nMETAPHOR BANK (reuse one if it fits, else make a new one from his world: takeaways, corner shop vs Costco, Luton streets, football, cars on Leagrave Road, print shop, market stalls):\n" . json_encode(ll_bank(), JSON_UNESCAPED_UNICODE) . "\n\n"
        . "Answer JSON only:\n{\"title\":\"headline that states the point, max 80 chars\",\"lines\":[3 short lines, bold-worthy numbers],\"tag\":\"model|price|capability|method|money|opportunity|warning\",\"cat\":[\"Images|Video|Voice|Music|Coding|Prices|Money\"],\"icon\":\"one of: $icons\",\"saves\":\"only if a verified price supports it, else empty\",\"metaphor\":\"…\",\"parallel\":\"the same pattern in another business he could copy\","
        . "\"compare\":{\"kind\":\"then-now|this-that|old-new|yours-new\",\"title\":\"…\",\"view\":\"bars|tag|table|race\",…the compare props…,\"source\":\"where each figure is from, with dates\",\"say\":\"one plain sentence on what the comparison shows\"} or null,"
        . "\"prices\":[only prices from 'verified': {\"product\",\"provider\",\"unit\",\"usd\",\"quality\",\"speed\",\"limits\"}],"
        . "\"replicate\":{\"biz\":\"one named SMR business\",\"steps\":[3 concrete steps]},\"opportunity\":{\"idea\":\"the money idea in one line\",\"who\":\"who pays (client type or named project)\",\"uses\":[\"which of his tools/projects it builds on\"],\"reach\":\"how he reaches them\",\"first\":\"first step this week\",\"effort\":\"low|medium|high\",\"deadline\":\"real deadline or trial end from the facts, else empty\",\"est\":\"estimate with workings, or empty\"} or null,\"community\":\"\",\"minor\":true|false,"
        . "\"check\":{\"q\":\"one quick recall question\",\"opts\":[3 options],\"a\":0},\"newMetaphor\":{\"idea\":\"…\",\"metaphor\":\"…\"} or null,"
        . "\"video\":{\"style\":\"$style\",\"signpost\":\"plain signpost like Here's the cost\",\"beats\":[3-6 beats {\"comp\":\"…\",\"props\":{…},\"say\":\"narration, 8-30 words\"}],\"end\":{\"sowhat\":\"…\",\"tryThis\":\"one action this week\",\"biz\":[\"…\"]}}}\n"
        . "Video: 45-80 s total (about 165 words), one idea. Beat 1 is the headline as big on-screen text (kinetic-text or news-desk) that works muted; include the metaphor visual early; context by 10 s; then a 'compare' beat (same figures as the card's compare) whenever compare isn't null; then the value. Use these components (props in braces, usd = number in US dollars): $comps. Use '$style' for at least one beat.";
    $out = ll_json(ll_claude(ll_writer_model(), $p, 2600, 'scripts'));
    if (!$out || empty($out['title'])) return null;
    $bad = ll_copy_problems($out + ['beats' => $out['video']['beats'] ?? [], 'end' => $out['video']['end'] ?? []], $facts);
    if ($bad) {   // one rewrite with the reasons; if still not clean, drop the money lines and mark for review
        $fix = ll_json(ll_claude(ll_writer_model(), $p . "\n\nYour last draft broke the honesty rules: " . implode('; ', $bad) . ". Rewrite it fixing exactly these. Last draft:\n" . json_encode($out, JSON_UNESCAPED_UNICODE), 2600, 'scripts'));
        if ($fix && !empty($fix['title'])) $out = $fix;
        $bad = ll_copy_problems($out + ['beats' => $out['video']['beats'] ?? [], 'end' => $out['video']['end'] ?? []], $facts);
        if ($bad) { $out['saves'] = ''; $out['review'] = $bad; if (array_filter($bad, fn($x) => str_contains($x, 'not backed') || str_contains($x, 'not in the checked'))) $out['compare'] = null; ll_log('copy check: ' . $r['id'] . ' ' . implode('; ', $bad)); }
    }
    if (!empty($out['newMetaphor']['metaphor'])) ll_db()->prepare('INSERT OR IGNORE INTO learn_metaphors (id, idea, metaphor, used, added) VALUES (?,?,?,?,?)')
        ->execute([substr(md5($out['newMetaphor']['metaphor']), 0, 10), $out['newMetaphor']['idea'] ?? '', $out['newMetaphor']['metaphor'], $r['id'], time()]);
    $conf = $ver['conf'] ?? $r['conf'];
    $src = LL_STRANDS[$r['strand']][2] ?? $r['strand'];
    $card = ['id' => $r['id'], 'title' => $out['title'], 'lines' => array_slice((array) $out['lines'], 0, 3), 'tag' => $out['tag'] ?? $r['tag'], 'cat' => (array) ($out['cat'] ?? [$r['cat']]),
        'icon' => $out['icon'] ?? 'chip', 'saves' => $out['saves'] ?? '', 'metaphor' => $out['metaphor'] ?? '', 'parallel' => $out['parallel'] ?? '', 'replicate' => $out['replicate'] ?? null,
        'community' => $out['community'] ?? '', 'conf' => $conf, 'source' => $src, 'url' => $r['url'], 'checked' => date('j M Y'), 'check' => $out['check'] ?? null, 'minor' => !empty($out['minor']),
        'maker' => $ver['page'], 'review' => $out['review'] ?? null, 'compare' => (!empty($out['compare']) && is_array($out['compare'])) ? $out['compare'] : null,
        'opportunity' => ll_opp_clean($out['opportunity'] ?? null)];
    $okUsd = array_map('floatval', $ver['ok']);   // only prices the maker's page confirmed go into the history
    foreach ((array) ($out['prices'] ?? []) as $pr) if (is_array($pr) && in_array((float) ($pr['usd'] ?? -1), $okUsd, true)) ll_price_add($pr, $src, $ver['page'] ?: $r['url']);
    $video = null;
    if (!empty($out['video']['beats'])) {
        $video = ['id' => 'v' . $r['id'], 'item' => $r['id'], 'title' => $out['title'], 'tag' => $card['tag'], 'conf' => $conf, 'source' => $src, 'url' => $r['url'], 'checked' => date('j M'),
            'style' => $out['video']['style'] ?? $style, 'signpost' => $out['video']['signpost'] ?? '', 'beats' => $out['video']['beats'], 'end' => ($out['video']['end'] ?? []) + ['source' => 'Source: ' . $src . ', checked ' . date('j M Y')], 'cat' => $card['cat']];
        $card['video'] = $video['id'];
    }
    return ['card' => $card, 'video' => $video];
}

/* ---------- daily pipeline ---------- */
/* Money angle (owner 12 Dec): keep only a usable opportunity; income figures always read as estimates. */
function ll_opp_clean($o): ?array {
    if (!is_array($o) || trim((string) ($o['idea'] ?? '')) === '') return null;
    $o = array_intersect_key($o, array_flip(['idea', 'who', 'uses', 'reach', 'first', 'effort', 'deadline', 'est', 'from']));
    $o['uses'] = array_values(array_filter(array_map('strval', (array) ($o['uses'] ?? []))));
    $e = trim((string) ($o['est'] ?? ''));
    if ($e !== '' && stripos($e, 'estimate') === false) $o['est'] = 'Estimate: ' . $e;
    return $o;
}
/* Weekly "Opportunities this week" (Sunday, after the drop): joins the week's cards, the laptop social read and what he already
   has into 3-5 concrete ways to make money. Same truth rules; one Claude call a week. */
function ll_opps_week(): int {
    $since = date('Y-m-d', strtotime('-7 days'));
    $s = ll_db()->prepare("SELECT data FROM learn_items WHERE status = 'post' AND day >= ? ORDER BY score DESC LIMIT 25"); $s->execute([$since]);
    $cards = [];
    foreach ($s->fetchAll() as $r) { $c = json_decode($r['data'], true) ?: []; $cards[] = ['id' => $c['id'] ?? '', 'title' => $c['title'] ?? '', 'lines' => $c['lines'] ?? [], 'opportunity' => $c['opportunity'] ?? null, 'source' => $c['source'] ?? '', 'url' => $c['url'] ?? '']; }
    $soc = ll_db()->query('SELECT data FROM learn_inbox ORDER BY created DESC LIMIT 1')->fetch();
    $socItems = $soc ? array_slice(json_decode($soc['data'], true)['items'] ?? [], 0, 15) : [];
    if (!$cards && !$socItems) return 0;
    $p = "You are Summar's commercial scout (SMR Studios, Luton). Here is everything he already has to sell with:\n" . json_encode(LL_SMR_ASSETS, JSON_UNESCAPED_UNICODE)
        . "\n\nHere is what changed in AI this week (checked cards) and what people were saying (laptop social read, opinion):\nCARDS: " . json_encode($cards, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
        . "\nSOCIALS: " . json_encode($socItems, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
        . "\n\nFind the 3-5 best ways for HIM to make money from this week, joining the dots between the news and his tools, skills, products, clients and reach (also things you believe he's capable of: new services, products, partner/affiliate/reseller programmes, early free trials, markets only he can reach). Rank by money for effort, favour monthly recurring income. Realistic and specific: name the client type or project and the first step. TRUTH: only facts from the cards/socials; deadlines only if given; income only as a labelled estimate with workings; opinions labelled. No hype, no advert copy, no curiosity gaps. British English, plain words.\n"
        . "Answer JSON only: [{\"title\":\"the opportunity, max 70 chars\",\"idea\":\"what it is in 1-2 lines\",\"who\":\"who pays\",\"uses\":[\"his tools/projects it builds on\"],\"reach\":\"how he reaches them\",\"first\":\"first step this week\",\"effort\":\"low|medium|high\",\"deadline\":\"\",\"est\":\"estimate with workings or empty\",\"from\":[\"card ids or 'socials'\"]}]";
    $j = ll_json(ll_claude(ll_writer_model(), $p, 2200, 'research')) ?: [];
    $out = [];
    foreach ((array) $j as $o) { $c = ll_opp_clean($o); if ($c) { $c['title'] = mb_substr((string) ($o['title'] ?? $c['idea']), 0, 80); $out[] = $c; } }
    if (!$out) return 0;
    ll_set('opps', json_encode(['week' => date('j M Y'), 'items' => array_slice($out, 0, 5)], JSON_UNESCAPED_UNICODE));
    return count($out);
}
function ll_due(string $k, int $every): bool { $l = (int) ll_kv('due_' . $k, '0'); if (time() - $l < $every) return false; ll_set('due_' . $k, (string) time()); return true; }
function ll_tick(): array {
    $c = ll_cfg(); $log = [];
    if (!$c['research'] || ll_key('claude') === '') return ['off'];
    date_default_timezone_set('Europe/London');
    /* 1. strands: each on its own clock (about every 12 h), a few per tick, time-boxed */
    $t0 = microtime(true);
    foreach (ll_strands() as $id => $st) {
        if (microtime(true) - $t0 > 40) break;
        if (!ll_due('strand_' . $id, 11 * 3600 + crc32($id) % 3600)) continue;
        try { $log[] = $id . ':' . ll_run_strand($id, $st); } catch (Throwable $e) { ll_log("strand $id: " . $e->getMessage()); }
    }
    /* 2. score new candidates */
    try { if (ll_due('score', 1800)) $log[] = 'scored ' . ll_score_batch(); } catch (Throwable $e) { ll_log('score: ' . $e->getMessage()); }
    /* 3. write the best few (3 on Lean, 4 Standard, 5 Full) once a day before the drop */
    $drop = strtotime(date('Y-m-d') . ' ' . $c['drop']);
    $today = date('Y-m-d'); $dow = (int) date('N');
    $dropDay = $c['weekends'] || $dow <= 5;
    if ($dropDay && time() >= $drop - 3600 && ll_kv('written_' . $today) === '') {
        ll_set('written_' . $today, '1');
        $log[] = 'wrote ' . ll_write_batch(['lean' => 3, 'standard' => 4, 'full' => 5][$c['preset']] ?? 4, $today, 0, true);
    }
    /* 4. the drop: one notification at drop time only if something big landed (max 2 a week) */
    if ($dropDay && time() >= $drop && ll_kv('dropped_' . $today) === '') { ll_set('dropped_' . $today, '1'); ll_drop_notify($today); }
    /* 4b. Sunday: opportunities this week (one writer call) */
    if ($dow === 7 && time() >= $drop && ll_kv('opps_' . $today) === '') {
        ll_set('opps_' . $today, '1');
        try { $log[] = 'opps ' . ll_opps_week(); } catch (Throwable $e) { ll_log('opps: ' . $e->getMessage()); }
    }
    /* 5. evening catch-up (optional, small): only big items (score 9+) that came in since the morning, max 2 */
    if ($c['evening'] && $dropDay && (int) date('G') >= 18 && ll_kv('evening_' . $today) === '') {
        ll_set('evening_' . $today, '1');
        $log[] = 'evening ' . ll_write_batch(2, $today, 9, false);
    }
    return $log;
}
/* Write cards (+ up to 2 videos) for the best kept items. Returns how many were written. */
function ll_write_batch(int $n, string $today, float $minScore, bool $setToday): int {
    $c = ll_cfg(); $done = 0;
    $s = ll_db()->prepare("SELECT * FROM learn_items WHERE status = 'kept' AND score >= ? ORDER BY score DESC, created DESC LIMIT $n"); $s->execute([$minScore]);
    foreach ($s->fetchAll() as $i => $r) {
        try {
            $w = ll_write($r);
            if (!$w) { ll_db()->prepare("UPDATE learn_items SET status = 'skip' WHERE id = ?")->execute([$r['id']]); continue; }
            ll_db()->prepare("UPDATE learn_items SET data = ?, status = 'post', day = ?, updated = ? WHERE id = ?")->execute([json_encode($w['card'], JSON_UNESCAPED_UNICODE), $today, time(), $r['id']]);
            if ($w['video'] && $i < 2) {
                ll_db()->prepare('INSERT OR REPLACE INTO learn_videos (id, item_id, data, style, voice, cost_pence, audio, assets, day, created, seen) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
                    ->execute([$w['video']['id'], $r['id'], json_encode($w['video'], JSON_UNESCAPED_UNICODE), $w['video']['style'], '', 0, '', '[]', $today, time(), 0]);
                if ($c['voice']) try { ll_tts_video($w['video']['id']); } catch (Throwable $e) { ll_log('tts: ' . $e->getMessage()); }
                /* the community layer: ask the weekly laptop read to check what people say about it */
                ll_queue_add($r['id'], 'What are people who actually tried it saying on X and Reddit about: ' . $w['card']['title'] . '?');
            }
            if ($i === 0 && $setToday) ll_set('today', $w['video']['id'] ?? $r['id']);
            $done++;
        } catch (Throwable $e) { ll_log('write ' . $r['id'] . ': ' . $e->getMessage()); if (str_contains($e->getMessage(), 'cap')) break; }
    }
    return $done;
}
function ll_drop_notify(string $day): void {
    $s = ll_db()->prepare("SELECT data, score FROM learn_items WHERE day = ? AND status = 'post' ORDER BY score DESC LIMIT 1"); $s->execute([$day]);
    $r = $s->fetch(); if (!$r) return;
    $card = json_decode($r['data'], true) ?: [];
    $affects = in_array($card['tag'] ?? '', ['price', 'warning'], true) && ($card['conf'] ?? '') === 'official';
    if ((float) $r['score'] >= 9 || $affects) ll_notify((string) $card['title'], ($card['lines'][0] ?? '') . ' · Open Learning Lab for the details.', 'drop-' . $day);
}
/* Notifications: big things only, honest wording, at most 2 a week, never at night. */
function ll_notify(string $title, string $body, string $tag): bool {
    $c = ll_cfg(); if (!$c['notify']) return false;
    $h = (int) date('G'); if ($h < 8 || $h >= 21) return false;
    $wk = 'push_' . date('o-W'); $n = (int) ll_kv($wk, '0'); if ($n >= 2) return false;
    if (preg_match(LL_BAIT, $title . ' ' . $body)) { ll_log('notify blocked (wording): ' . $title); return false; }
    require_once __DIR__ . '/push.php';
    push_all('Learning Lab: ' . mb_substr($title, 0, 70), mb_substr($body, 0, 140), '/learn/', 'learn-' . $tag);
    ll_set($wk, (string) ($n + 1));
    return true;
}
/* "Action needed" alert format for anything only he can do (logins, codes, approvals). Doesn't count against the 2 a week. */
function ll_action_needed(string $what, string $doThis, string $waiting): void {
    require_once __DIR__ . '/push.php';
    push_all('Action needed: ' . mb_substr($what, 0, 60), 'Do this: ' . mb_substr($doThis, 0, 90) . ' · Waiting on: ' . mb_substr($waiting, 0, 50), '/learn/', 'learn-action');
}

/* ---------- feed for the app ---------- */
function ll_feed(): array {
    $seed = json_decode((string) @file_get_contents(dirname(__DIR__) . '/learn/seed.json'), true) ?: [];
    $items = []; $videos = [];
    foreach (ll_db()->query("SELECT data FROM learn_items WHERE status = 'post' ORDER BY day DESC, score DESC LIMIT 40")->fetchAll() as $r) $items[] = json_decode($r['data'], true);
    foreach (ll_db()->query('SELECT * FROM learn_videos ORDER BY created DESC LIMIT 14')->fetchAll() as $r) { $v = json_decode($r['data'], true); if ($r['audio'] !== '') $v['audio'] = 'api.php?a=audio&id=' . rawurlencode($r['id']); $videos[] = $v; }
    if (!$items) $items = $seed['items'] ?? [];          // until research is on, the checked seed content
    if (!$videos) $videos = $seed['videos'] ?? [];
    $pb = $seed['playbook'] ?? []; $mine = [];
    foreach (ll_db()->query('SELECT data FROM learn_playbook ORDER BY updated DESC')->fetchAll() as $r) $mine[] = json_decode($r['data'], true);
    $ids = array_column($mine, 'id'); foreach ($pb as $p) if (!in_array($p['id'], $ids, true)) $mine[] = $p;
    $soc = ll_db()->query('SELECT data, week FROM learn_inbox ORDER BY created DESC LIMIT 1')->fetch();
    $socials = $soc ? ['week' => $soc['week'], 'items' => json_decode($soc['data'], true)['items'] ?? []] : ($seed['socials'] ?? ['items' => []]);
    $mets = $seed['metaphors'] ?? [];
    foreach (ll_db()->query('SELECT * FROM learn_metaphors ORDER BY added DESC')->fetchAll() as $m) $mets[] = ['id' => $m['id'], 'idea' => $m['idea'], 'metaphor' => $m['metaphor'], 'used' => [$m['used']]];
    return ['items' => $items, 'videos' => $videos, 'playbook' => $mine, 'week' => $seed['week'] ?? [], 'metaphors' => $mets, 'socials' => $socials, 'opps' => json_decode(ll_kv('opps', ''), true) ?: ($seed['opps'] ?? ['items' => []]), 'cfg' => ll_cfg_public(),
        'state' => json_decode(ll_kv('state', '{}'), true) ?: (object) []];
}
function ll_cfg_public(): array {
    $c = ll_cfg(); $c['spent'] = ll_spent(); $c['keys'] = [];
    foreach (['claude', 'gemini', 'eleven', 'youtube'] as $k) { $h = ll_key_hint($k); if ($h !== '') $c['keys'][$k] = $h; }
    $c['ai'] = ll_key('claude') !== ''; $c['voice'] = $c['voice'] && (ll_key('eleven') !== '' || ll_key('gemini') !== '');
    $c['today'] = ll_kv('today') ?: 'v02'; $c['bridge'] = ll_kv('bridge') !== '';
    $c['drop'] = $c['drop']; $c['month'] = date('F');
    return $c;
}

/* ---------- explain differently + ask (cheap model, cached) ---------- */
function ll_item(string $id): ?array {
    $s = ll_db()->prepare('SELECT data FROM learn_items WHERE id = ?'); $s->execute([$id]); $d = $s->fetchColumn();
    if ($d) return json_decode($d, true);
    $seed = json_decode((string) @file_get_contents(dirname(__DIR__) . '/learn/seed.json'), true) ?: [];
    foreach (array_merge($seed['items'] ?? [], $seed['videos'] ?? []) as $i) if ($i['id'] === $id) return $i;
    return null;
}
function ll_safe_html(string $h): string { return strip_tags($h, '<b><br><ol><ul><li><p>'); }
function ll_explain(string $id, string $style): string {
    $styles = ['5w' => 'the 5 Ws (What, Who, When, Where, Why it matters) as 5 short labelled lines', 'numbers' => 'numbers only: just the key figures as a short bullet list with £ beside $', 'business' => 'the business angle: what it means for his named SMR businesses, 3 short lines', 'steps' => 'step-by-step: 3-5 numbered steps he can follow', 'metaphor' => 'one real-world metaphor from his world plus the same pattern in another business', 'money' => 'the money in it for him: one realistic way he could earn from this with what he already has (SMR ASSETS below), who pays, the first step this week and the effort; any income only as a labelled estimate with workings, or say plainly there is no honest money angle', 'compare' => 'compare and contrast as a short list: then vs now, this vs other services (price, quality, speed, limits), old vs new version, and what SMR uses now vs this. Only figures from the item or the dated PRICE HISTORY (say the date); write "not published" rather than guess; skip any comparison with no checked figure'];
    if (!isset($styles[$style])) throw new RuntimeException('Unknown style.');
    $ck = 'x_' . $id . '_' . $style; $s = ll_db()->prepare('SELECT v FROM learn_cache WHERE k = ?'); $s->execute([$ck]); $v = $s->fetchColumn();
    if ($v) return (string) $v;
    $it = ll_item($id); if (!$it) throw new RuntimeException('Item not found.');
    $html = ll_safe_html(ll_claude(LL_HAIKU, "Re-explain this Learning Lab item for Summar (SMR Studios, Luton; visual learner, short attention span) as $styles[$style]. British English, plain words, true: punchy is fine, but no new numbers that aren't in the item" . ($style === 'compare' ? ' or the price history' : '') . ". Output simple HTML using only <b>, <br>, <ol>, <ul>, <li>. Max " . ($style === 'compare' ? 110 : 70) . " words.\n\n" . json_encode($it, JSON_UNESCAPED_UNICODE) . ($style === 'compare' ? "\n\nPRICE HISTORY (dated, sourced):\n" . json_encode(ll_price_history(json_encode($it, JSON_UNESCAPED_UNICODE)), JSON_UNESCAPED_UNICODE) . "\nSMR USES NOW: " . json_encode(LL_SMR_USES) : '') . ($style === 'money' ? "\n\nSMR ASSETS:\n" . json_encode(LL_SMR_ASSETS, JSON_UNESCAPED_UNICODE) : ''), 400, 'research'));
    ll_db()->prepare('INSERT OR REPLACE INTO learn_cache (k, v, at) VALUES (?,?,?)')->execute([$ck, $html, time()]);
    return $html;
}
function ll_ask(string $id, string $q): string {
    $it = ll_item($id); if (!$it) throw new RuntimeException('Item not found.');
    $src = '';
    if (!empty($it['url'])) { $ck = 'src_' . md5($it['url']); $s = ll_db()->prepare('SELECT v FROM learn_cache WHERE k = ?'); $s->execute([$ck]); $src = (string) $s->fetchColumn();
        if ($src === '') { [$code, $b] = ll_get($it['url'], 12); $src = $code === 200 ? mb_substr(ll_text($b), 0, 12000) : ''; ll_db()->prepare('INSERT OR REPLACE INTO learn_cache (k, v, at) VALUES (?,?,?)')->execute([$ck, $src, time()]); } }
    return trim(ll_claude(ll_cfg()['preset'] === 'full' ? LL_SONNET : LL_HAIKU, "Summar (SMR Studios, Luton) asks a follow-up about this Learning Lab item. Answer in under 120 words, British English, plain and honest. Use only the item and the source text; if they don't answer it, say so and say where to check. Never invent prices.\n\nITEM:\n" . json_encode($it, JSON_UNESCAPED_UNICODE) . "\n\nSOURCE TEXT:\n" . $src . "\n\nQUESTION: " . $q, 500, 'research'));
}

/* ---------- voice: ElevenLabs (main) / Gemini TTS (Lean) ---------- */
function ll_tts(string $text, string $ref): string {
    $c = ll_cfg(); if (!$c['voice']) throw new RuntimeException('Voice is off in Settings.');
    $text = mb_substr(trim($text), 0, 4500); $hash = substr(hash('sha256', $text . $c['voiceId'] . $c['preset']), 0, 24);
    $file = ll_dir('audio') . '/' . $hash . '.mp3'; if (is_file($file)) return $file;
    $el = ll_key('eleven');
    if ($el !== '' && $c['voiceId'] !== '' && $c['preset'] !== 'lean') {
        $usd = mb_strlen($text) / 1000 * LL_EL_PER_1K;
        if (!ll_can_spend($usd)) throw new RuntimeException('Monthly cap reached.');
        $c2 = curl_init('https://api.elevenlabs.io/v1/text-to-speech/' . rawurlencode(ll_voice_id($c['voiceId'])) . '?output_format=mp3_44100_128');
        curl_setopt_array($c2, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 90, CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode(['text' => $text, 'model_id' => 'eleven_multilingual_v2', 'voice_settings' => ['stability' => .45, 'similarity_boost' => .8]]),
            CURLOPT_HTTPHEADER => ['xi-api-key: ' . $el, 'Content-Type: application/json', 'Accept: audio/mpeg']]);
        $b = curl_exec($c2); $code = (int) curl_getinfo($c2, CURLINFO_HTTP_CODE); curl_close($c2);
        if ($code !== 200 || !$b) throw new RuntimeException('ElevenLabs didn\'t make the audio (' . $code . ').');
        file_put_contents($file, $b); ll_cost('voice', $usd, 'ElevenLabs ' . mb_strlen($text) . ' chars', $ref); return $file;
    }
    $g = ll_key('gemini'); if ($g === '') throw new RuntimeException('Add an ElevenLabs key and voice, or a Gemini key, in Settings.');
    $usd = mb_strlen($text) / 1000 * LL_GTTS_PER_1K; if (!ll_can_spend($usd)) throw new RuntimeException('Monthly cap reached.');
    $c2 = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . LL_GEMINI_TTS . ':generateContent');
    curl_setopt_array($c2, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 90, CURLOPT_POST => true, CURLOPT_HTTPHEADER => ['x-goog-api-key: ' . $g, 'Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode(['contents' => [['parts' => [['text' => 'Read this warmly and casually, in a young British Asian Luton accent: ' . $text]]]], 'generationConfig' => ['responseModalities' => ['AUDIO'], 'speechConfig' => ['voiceConfig' => ['prebuiltVoiceConfig' => ['voiceName' => 'Puck']]]]])]);
    $j = json_decode((string) curl_exec($c2), true) ?: []; curl_close($c2);
    $pcm = base64_decode((string) ($j['candidates'][0]['content']['parts'][0]['inlineData']['data'] ?? ''));
    if ($pcm === '') throw new RuntimeException('Gemini TTS didn\'t answer: ' . ($j['error']['message'] ?? 'no audio'));
    $wav = $file . '.wav';
    file_put_contents($wav, 'RIFF' . pack('V', 36 + strlen($pcm)) . 'WAVEfmt ' . pack('VvvVVvv', 16, 1, 1, 24000, 48000, 2, 16) . 'data' . pack('V', strlen($pcm)) . $pcm);
    @rename($wav, $file); ll_cost('voice', $usd, 'Gemini TTS ' . mb_strlen($text) . ' chars', $ref);
    return $file;
}
/* The voice field takes a name (looked up in his ElevenLabs voices, cached) or an ID. */
function ll_voice_id(string $v): string {
    if (preg_match('/^[A-Za-z0-9]{18,32}$/', $v)) return $v;
    $ck = 'voice_' . md5($v); $id = ll_kv($ck); if ($id !== '') return $id;
    [$code, $b] = ll_get('https://api.elevenlabs.io/v2/voices?search=' . rawurlencode($v), 15, ['xi-api-key: ' . ll_key('eleven')]);
    foreach ((json_decode($b, true) ?: [])['voices'] ?? [] as $x) if (strcasecmp($x['name'] ?? '', $v) === 0) { ll_set($ck, $x['voice_id']); return $x['voice_id']; }
    throw new RuntimeException('Couldn\'t find a voice called "' . $v . '" in your ElevenLabs account.');
}
function ll_tts_video(string $vid): void {
    $s = ll_db()->prepare('SELECT data FROM learn_videos WHERE id = ?'); $s->execute([$vid]); $v = json_decode((string) $s->fetchColumn(), true); if (!$v) return;
    $text = implode(' ', array_map(fn($b) => (string) ($b['say'] ?? ''), $v['beats'] ?? [])) . ' What this means for SMR. ' . ($v['end']['sowhat'] ?? '') . ' Try this: ' . ($v['end']['tryThis'] ?? '');
    $f = ll_tts($text, $vid);
    ll_db()->prepare('UPDATE learn_videos SET audio = ?, voice = ? WHERE id = ?')->execute([basename($f), ll_cfg()['voiceId'], $vid]);
}

/* ---------- optional paid hooks (all OFF until he switches them on; every call checks the cap) ---------- */
function ll_gemini_call(string $model, array $body, string $kind, float $usd, string $ref): array {
    $g = ll_key('gemini'); if ($g === '') throw new RuntimeException('No Gemini key.');
    if (!ll_can_spend($usd)) throw new RuntimeException('Monthly cap reached.');
    $c = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . $model . ':generateContent');
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 170, CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($body), CURLOPT_HTTPHEADER => ['x-goog-api-key: ' . $g, 'Content-Type: application/json']]);
    $j = json_decode((string) curl_exec($c), true) ?: []; $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE); curl_close($c);
    if ($code !== 200) throw new RuntimeException('Gemini: ' . ($j['error']['message'] ?? $code));
    ll_cost($kind, $usd, $model, $ref);
    return $j;
}
/* A picture for an item (Nano Banana 3 at 1K, about $0.034), only where it genuinely helps. */
function ll_picture(string $prompt, string $ref): string {
    if (!ll_cfg()['pictures']) throw new RuntimeException('Pictures are off.');
    $j = ll_gemini_call(LL_NB3, ['contents' => [['parts' => [['text' => $prompt . ' Clean, real-looking, no text in the picture.']]]], 'generationConfig' => ['responseModalities' => ['IMAGE'], 'imageConfig' => ['imageSize' => '1K', 'aspectRatio' => '9:16']]], 'pictures', 0.034, $ref);
    foreach ($j['candidates'][0]['content']['parts'] ?? [] as $p) if (!empty($p['inlineData']['data'])) { $f = ll_dir('pics') . '/' . preg_replace('/\W/', '', $ref) . '.png'; file_put_contents($f, base64_decode($p['inlineData']['data'])); return $f; }
    throw new RuntimeException('No picture came back.');
}
/* A week's backing track (Lyria, about $0.08 a song), reused for 7 days. */
function ll_music(): string {
    $f = ll_dir('music') . '/' . date('o-W') . '.mp3'; if (is_file($f)) return $f;
    if (ll_cfg()['preset'] === 'lean') throw new RuntimeException('Music is off on Lean.');
    $j = ll_gemini_call(LL_LYRIA, ['contents' => [['parts' => [['text' => 'A calm, upbeat 60-second instrumental backing track for short explainer videos: light beat, warm keys, no vocals.']]]]], 'music', 0.08, 'week-' . date('o-W'));
    foreach ($j['candidates'][0]['content']['parts'] ?? [] as $p) if (!empty($p['inlineData']['data'])) { file_put_contents($f, base64_decode($p['inlineData']['data'])); return $f; }
    throw new RuntimeException('No music came back.');
}
/* An AI "hero" clip for a big launch: Gemini Omni Flash 720p, max 4 a month, about $0.07 a second. */
function ll_hero_clip_allowed(): bool {
    if (!ll_cfg()['aivideo']) return false;
    $s = ll_db()->prepare("SELECT COUNT(*) FROM learn_costs WHERE month = ? AND kind = 'video'"); $s->execute([ll_month()]);
    return (int) $s->fetchColumn() < 4 && ll_can_spend(8 * 0.07);
}

/* ---------- laptop bridge (weekly Claude-in-Chrome social read) ---------- */
function ll_bridge_key(): string { $k = ll_kv('bridge'); if ($k === '') { $k = rand_token(30); ll_set('bridge', $k); } return $k; }
function ll_bridge_ok(): bool { $k = ll_kv('bridge'); $got = (string) ($_SERVER['HTTP_X_BRIDGE_KEY'] ?? $_GET['k'] ?? ''); return $k !== '' && $got !== '' && hash_equals($k, $got); }
function ll_inbox(array $in): array {
    $items = [];
    foreach (array_slice((array) ($in['items'] ?? []), 0, 40) as $x) {
        if (!is_array($x) || empty($x['title'])) continue;
        $t = mb_substr((string) $x['title'], 0, 140);
        if (preg_match(LL_BAIT, $t)) $t = preg_replace(LL_BAIT, '', $t);
        $items[] = ['id' => 's' . substr(md5($t . ($x['url'] ?? '')), 0, 10), 'title' => trim($t), 'lines' => array_slice(array_map(fn($l) => mb_substr((string) $l, 0, 220), (array) ($x['lines'] ?? [])), 0, 4),
            'tag' => in_array($x['tag'] ?? '', ['model', 'price', 'capability', 'method', 'money', 'warning'], true) ? $x['tag'] : 'method', 'cat' => (array) ($x['cat'] ?? ['Money']),
            'conf' => 'rumour', 'community' => mb_substr((string) ($x['community'] ?? ''), 0, 400), 'metaphor' => mb_substr((string) ($x['metaphor'] ?? ''), 0, 200),
            'replicate' => isset($x['replicate']['steps']) ? ['biz' => mb_substr((string) ($x['replicate']['biz'] ?? 'SMR'), 0, 60), 'steps' => array_slice(array_map('strval', (array) $x['replicate']['steps']), 0, 3)] : null,
            'deadline' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($x['deadline'] ?? '')) ? $x['deadline'] : null,
            'source' => mb_substr((string) ($x['source'] ?? 'Weekly social read'), 0, 80), 'url' => filter_var($x['url'] ?? '', FILTER_VALIDATE_URL) ?: '', 'checked' => date('j M Y'), 'icon' => 'phone'];
    }
    $week = date('o-W');
    ll_db()->prepare('INSERT OR REPLACE INTO learn_inbox (id, week, data, created) VALUES (?,?,?,?)')->execute([$week, $week, json_encode(['items' => $items, 'skipped' => $in['skipped'] ?? []], JSON_UNESCAPED_UNICODE), time()]);
    foreach ((array) ($in['answers'] ?? []) as $a) if (!empty($a['id'])) ll_db()->prepare("UPDATE learn_queue SET status = 'done', answer = ?, done = ? WHERE id = ?")->execute([mb_substr((string) ($a['answer'] ?? ''), 0, 2000), time(), (string) $a['id']]);
    return ['ok' => true, 'saved' => count($items), 'week' => $week];
}
function ll_queue_add(string $itemId, string $ask): void {
    ll_db()->prepare('INSERT OR IGNORE INTO learn_queue (id, item_id, ask, status, created) VALUES (?,?,?,?,?)')->execute([substr(md5($itemId . $ask), 0, 12), $itemId, mb_substr($ask, 0, 300), 'open', time()]);
}
function ll_queue_open(): array { return ll_db()->query("SELECT id, item_id, ask, created FROM learn_queue WHERE status = 'open' ORDER BY created LIMIT 20")->fetchAll(); }

/* ---------- widget (Scriptable) ---------- */
function ll_widget(): array {
    $f = ll_feed(); $today = $f['cfg']['today']; $one = null;
    foreach (array_merge($f['videos'], $f['items']) as $x) if (($x['id'] ?? '') === $today) { $one = $x; break; }
    $one = $one ?: ($f['videos'][0] ?? $f['items'][0] ?? null);
    $t = array_sum($f['cfg']['spent']);
    return ['title' => $one['title'] ?? 'Nothing new today', 'tag' => $one['tag'] ?? '', 'spent' => round($t, 2), 'cap' => $f['cfg']['cap'], 'url' => 'https://' . ($_SERVER['HTTP_HOST'] ?? 'smrgraphics.co.uk') . '/learn/'];
}

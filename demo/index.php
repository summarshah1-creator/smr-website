<?php
/* SMR Digital private demo showroom. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
security_headers(true);
header('Cache-Control: no-store');

$token = (string) ($_GET['k'] ?? '');
try { deck_inbox_import(); } catch (Throwable $e) {}
$preview = isset($_GET['preview']) && admin_token();
$view = 'landing';
$demos = [];
$expires = 0;
$tips = true;
$link = null;
$pinApps = [];
$pinLen = 4;
$noPin = false;
$direct = false;
$clean = false;
$autoOpen = false;
$deckOn = true;
$pinDeck = false;
$pinDecks = [];

if ($preview) {
    $view = 'showroom';
    foreach (db()->query('SELECT * FROM demos ORDER BY sort, name') as $d) $demos[] = demo_public($d) + ['enabled' => (int) $d['enabled']];
} else {
    $vs = visitor_session();
    if ($token === '' && $vs) { header('Location: ' . link_path($vs[0]), true, 302); exit; }
    if ($token !== '') {
        $link = link_by_token($token);
        if (!$link) {
            $g = db()->prepare('SELECT 1 FROM gone_links WHERE token = ?');
            $g->execute([$token]);
            $view = $g->fetchColumn() ? 'removed' : 'invalid';
        } elseif ($vs && (int) $vs[0]['id'] === (int) $link['id']) {
            [$l, $s] = $vs;
            if (session_state($l, $s) === 'ok') {
                $view = 'showroom';
                $expires = session_expiry($l, $s);
                $tips = (bool) $l['tips'];
                $direct = (int) ($l['direct'] ?? 0) === 1;
                $clean = (int) ($l['clean'] ?? 0) === 1 && count(link_apps($l)) === 1; // clean preview: slim bar only
                if ($clean) { $direct = true; $tips = false; }
                $deckOn = (int) ($l['deck'] ?? 1) === 1 && !$clean;
                $allowed = link_apps($l);
                $all = [];
                foreach (db()->query('SELECT * FROM demos WHERE enabled = 1 ORDER BY sort, name') as $d) $all[$d['slug']] = $d;
                foreach ($allowed as $slug) if (isset($all[$slug])) $demos[] = demo_public($all[$slug]);
            } else {
                $view = 'expired';
            }
        } else {
            [$st] = link_status($link);
            $view = ($st === 'revoked' || $st === 'expired') ? 'expired' : 'pin';
            if ($view === 'pin') {
                $pinLen = max(4, strlen((string) $link['pin']));
                $noPin = (string) $link['pin'] === '';
                $clean = (int) ($link['clean'] ?? 0) === 1 && count(link_apps($link)) === 1;
                $autoOpen = false; // owner rule: no-PIN links always show the landing page with an Enter button first
                $all = [];
                foreach (db()->query('SELECT * FROM demos WHERE enabled = 1') as $d) $all[$d['slug']] = $d;
                foreach (link_apps($link) as $slug) if (isset($all[$slug])) {
                    $pd = demo_public($all[$slug]);
                    if ($pd['deck'] && (int) ($link['deck'] ?? 1) === 1 && !$clean) { $pinDeck = true; $pinDecks[] = ['slug' => $pd['slug'], 'name' => $pd['name'], 'tagline' => $pd['tagline']] + $pd['deck']; }
                    $pinApps[] = ['name' => $pd['name'], 'icon' => $pd['icon'] . '&k=' . rawurlencode($token)];
                }
            }
        }
    }
}

// Count every time the link itself is opened (not link-preview robots, not the owner).
if ($link && !$preview && !admin_token()) {
    $ua = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
    if ($ua !== '' && !preg_match('/bot|crawl|spider|preview|facebookexternalhit|whatsapp|telegram|slack|discord|skype|linkedin|embedly|curl|wget|python|headless/i', $ua)) {
        db()->prepare('UPDATE links SET views = views + 1, last_view = ? WHERE id = ?')->execute([now(), $link['id']]);
    }
}
// Link previews (WhatsApp, iMessage...): app icon + "<App> Demo - SMR Digital".
$pageTitle = 'SMR Digital · Private demos';
$og = null;
if ($link && !$preview) {
    $names = [];
    foreach (link_apps($link) as $sl) { $dd = demo_by_slug($sl); if ($dd) $names[] = $dd['name']; }
    if (count($names) === 1) $pageTitle = $names[0] . ' Demo - SMR Digital';
    elseif (count($names) === 2) $pageTitle = $names[0] . ' & ' . $names[1] . ' Demos - SMR Digital';
    else $pageTitle = 'App Demos - SMR Digital';
    $scheme = is_https() || !preg_match('/^(127\.|localhost)/', (string) ($_SERVER['HTTP_HOST'] ?? '')) ? 'https' : 'http';
    $base = $scheme . '://' . preg_replace('/[^A-Za-z0-9.:-]/', '', (string) ($_SERVER['HTTP_HOST'] ?? 'smrgraphics.co.uk'));
    $ogCard = count($names) === 1 && ($sd = demo_by_slug(link_apps($link)[0] ?? '')) && demo_share_path($sd);
    $og = ['card' => $ogCard, 'title' => $pageTitle, 'url' => $base . link_path($link),
        'image' => $base . '/demo/og.php?k=' . rawurlencode($link['token']) . '&v=' . substr(md5($link['apps']), 0, 6),
        'desc' => (count($names) === 1 && ($od = demo_by_slug(link_apps($link)[0] ?? '')) && trim((string) ($od['tagline'] ?: $od['description'])) !== '') ? 'Demo · ' . trim((string) ($od['tagline'] ?: $od['description'])) . '. Designed & built by SMR Digital.' : (count($names) === 1 ? 'A private demo of the ' . $names[0] . ' app' : 'Private demos of ' . (count($names) > 1 ? implode(', ', array_slice($names, 0, -1)) . ' and ' . end($names) : 'our apps')) . ', designed & built by SMR Digital.'];
}
$mark = (string) @file_get_contents(SITE_ROOT . '/assets/smr-mark.svg');
$mark = preg_replace('/<svg /', '<svg aria-hidden="true" focusable="false" ', $mark, 1);
$waRequest = 'https://wa.me/' . WHATSAPP . '?text=' . rawurlencode("Hi Summar, my SMR Digital demo session has ended. Could I have a new PIN please?");
$waAsk = 'https://wa.me/' . WHATSAPP . '?text=' . rawurlencode("Hi Summar, I'd like a demo of the SMR Digital apps please.");
$waHelp = 'https://wa.me/' . WHATSAPP . '?text=' . rawurlencode("Hi Summar, I'm looking at the SMR Digital demos and have a question.");
if (!$deckOn) foreach ($demos as &$dm) $dm['deck'] = null;
unset($dm);
/* Apps built for tablets as well as phones: on any touch device (phone or tablet, incl. iPadOS that reports a Mac) they open
   full screen, never inside the phone mock-up (owner 6 Dec). Other demos keep the phone frame on wide screens as before. */
$touchFull = ['masjid-e-ali'];
$boot = ['touchFull' => $touchFull, 'clean' => $clean, 'auto' => $autoOpen, 'nolimit' => $expires > now() + 50 * 365 * 86400, 'direct' => $direct, 'view' => $view, 'token' => $token, 'preview' => $preview, 'now' => now(), 'expires' => $expires, 'tips' => $tips, 'demos' => $demos];
?><!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#08080f">
<title><?= h($pageTitle) ?></title>
<?php if ($og): ?>
<?php if (!$og['card']): ?>
<link rel="icon" href="<?= h($og['image']) ?>">
<link rel="apple-touch-icon" href="<?= h($og['image']) ?>">
<?php endif; ?>
<meta property="og:type" content="website">
<meta property="og:site_name" content="SMR Digital">
<meta property="og:title" content="<?= h($og['title']) ?>">
<meta property="og:description" content="<?= h($og['desc']) ?>">
<meta property="og:url" content="<?= h($og['url']) ?>">
<meta property="og:image" content="<?= h($og['image']) ?>">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="<?= $og['card'] ? 1200 : 600 ?>">
<meta property="og:image:height" content="<?= $og['card'] ? 630 : 600 ?>">
<meta name="twitter:card" content="<?= $og['card'] ? 'summary_large_image' : 'summary' ?>">
<meta name="twitter:title" content="<?= h($og['title']) ?>">
<meta name="twitter:description" content="<?= h($og['desc']) ?>">
<meta name="twitter:image" content="<?= h($og['image']) ?>">
<meta name="description" content="<?= h($og['desc']) ?>">
<?php else: ?>
<link rel="icon" href="/assets/icon.png">
<?php endif; ?>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Manrope:wght@400;500;600;700&family=Poppins:wght@300&display=swap" rel="stylesheet">
<style>
html{touch-action:manipulation;-webkit-text-size-adjust:100%}
:root{--bg:#08080f;--bg2:#0e0e1a;--card:#13131f;--line:rgba(255,255,255,.09);--ink:#f2f2fa;--muted:#a3a3bd;--a1:#5b5bff;--a2:#d63bff;--grad:linear-gradient(110deg,var(--a1),var(--a2));--hh:58px;--warn:#ffb547;--bad:#ff5470}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%}
body{background:var(--bg);color:var(--ink);font-family:Manrope,system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent}
body.locked{overflow:hidden}
a{color:inherit;text-decoration:none}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.glow{position:fixed;inset:0;pointer-events:none;background:radial-gradient(60% 40% at 15% 0%,rgba(91,91,255,.22),transparent 70%),radial-gradient(50% 40% at 100% 10%,rgba(214,59,255,.16),transparent 70%)}
/* header */
.hd{position:fixed;z-index:50;top:0;left:0;right:0;height:calc(var(--hh) + env(safe-area-inset-top));padding:env(safe-area-inset-top) max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left));display:flex;align-items:center;gap:8px;background:rgba(8,8,15,.94);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.hd::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:1px;background:var(--grad);opacity:.55}
.brand{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0;margin-right:auto}
.brand small{font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);white-space:nowrap;font-weight:600}
.brand .lg{display:flex;align-items:center;gap:5px;height:15px;overflow:visible}
.brand .lg svg{height:13px;width:auto;display:block}
.brand .lg span{font-family:Poppins,sans-serif;font-weight:300;font-size:14px;letter-spacing:.02em;line-height:1.25;padding-bottom:.15em;margin-bottom:-.15em;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.timer{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:5px 10px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.04);line-height:1;min-width:86px;transition:background .3s,border-color .3s}
.timer small{font-size:8.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);font-weight:700;white-space:nowrap}
.timer b{font-family:Sora,sans-serif;font-size:15px;font-variant-numeric:tabular-nums;margin-top:3px;letter-spacing:.02em}
.timer.low{border-color:rgba(255,181,71,.6);background:rgba(255,181,71,.12)}.timer.low b{color:var(--warn)}
.timer.crit{border-color:rgba(255,84,112,.7);background:rgba(255,84,112,.16);animation:pulse 1s ease-in-out infinite}.timer.crit b{color:var(--bad)}
@keyframes pulse{50%{box-shadow:0 0 0 4px rgba(255,84,112,.18)}}
.hbtn{height:38px;padding:0 12px;border-radius:12px;display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:13px;white-space:nowrap}
.hbtn.homebtn{background:rgba(255,255,255,.06);border:1px solid var(--line);font-size:14px}.hbtn.homebtn svg{width:17px;height:17px}
body.owner .hbtn.all,body.owner .viewsw+.hbtn,body.owner .hbtn.exit{display:none}
/* owner view: slim, minimal top bar */
body.owner{--hh:42px}body.owner .hd{gap:6px}body.owner .brand small{display:none}body.owner .brand .lg svg{height:11px}body.owner .brand .lg span{font-size:12px}body.owner .hbtn{height:28px;border-radius:9px;font-size:12px;padding:0 9px;gap:4px}body.owner .hbtn.icon{width:28px;padding:0}body.owner .hbtn.icon svg{width:14px;height:14px}body.owner .hbtn.homebtn{font-size:12px}body.owner .hbtn.homebtn svg{width:13px;height:13px}
.hbtn.all{background:var(--grad);color:#fff;box-shadow:0 6px 18px -8px rgba(214,59,255,.7)}
.hbtn.all svg{width:15px;height:15px}
.hbtn.icon{width:38px;padding:0;justify-content:center;border:1px solid var(--line);background:rgba(255,255,255,.04)}
.hbtn.icon svg{width:18px;height:18px}
.hbtn.exit{border:1px solid var(--line)}
.menu{position:fixed;z-index:60;top:calc(var(--hh) + env(safe-area-inset-top) + 6px);right:max(12px,env(safe-area-inset-right));width:240px;background:#151522;border:1px solid var(--line);border-radius:16px;padding:6px;box-shadow:0 20px 50px -10px rgba(0,0,0,.7);display:none}
.menu.on{display:block}
.menu a,.menu button{display:flex;width:100%;align-items:center;gap:10px;padding:11px 12px;border-radius:11px;font-size:14px;font-weight:600;text-align:left}
.menu a:hover,.menu button:hover{background:rgba(255,255,255,.06)}
.menu svg{width:18px;height:18px;flex:none;opacity:.85}
.menu hr{border:0;border-top:1px solid var(--line);margin:4px 6px}
@media(max-width:560px){.hbtn.exit,.hbtn.all .lbl-long{display:none}}
@media(min-width:561px){.hbtn.all .lbl-short{display:none}}
@media(max-width:360px){.brand small{font-size:8.5px}.timer{min-width:76px;padding:5px 7px}.hbtn{padding:0 9px}}
/* main */
main{position:relative;padding:calc(var(--hh) + env(safe-area-inset-top) + 26px) max(18px,env(safe-area-inset-right)) calc(40px + env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));max-width:1080px;margin:0 auto}
.eyebrow{display:inline-flex;align-items:center;gap:7px;font-size:11.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#cfc4ff}
.eyebrow i{width:7px;height:7px;border-radius:50%;background:var(--grad);box-shadow:0 0 12px var(--a2)}
h1{font-family:Sora,sans-serif;font-size:clamp(26px,6.4vw,40px);line-height:1.08;letter-spacing:-.02em;margin:12px 0 10px}
h1 em{font-style:normal;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.lead{color:var(--muted);font-size:15.5px;line-height:1.55;max-width:560px}
.grid{display:grid;grid-template-columns:1fr;gap:12px;margin-top:24px}
@media(min-width:700px){.grid{grid-template-columns:1fr 1fr;gap:16px}}
@media(min-width:1000px){.grid{grid-template-columns:1fr 1fr 1fr}}
.card{position:relative;display:flex;gap:14px;align-items:center;padding:14px;border-radius:20px;background:linear-gradient(180deg,rgba(255,255,255,.045),rgba(255,255,255,.02));border:1px solid var(--line);text-align:left;width:100%;transition:transform .2s,border-color .2s,background .2s;overflow:hidden}
.card:hover{transform:translateY(-2px);border-color:rgba(214,59,255,.45)}
.card:active{transform:scale(.985)}
.card::before{content:"";position:absolute;inset:auto -30% -60% auto;width:140px;height:140px;border-radius:50%;background:var(--acc,#5b5bff);opacity:.13;filter:blur(30px)}
.card img{width:66px;height:66px;border-radius:17px;flex:none;object-fit:cover;background:#1c1c2a;box-shadow:0 8px 22px -10px rgba(0,0,0,.8),0 0 0 1px rgba(255,255,255,.08)}
.card .tx{min-width:0;flex:1}
.card h3{font-family:Sora,sans-serif;font-size:16.5px;letter-spacing:-.01em}
.card .tg{font-size:12.5px;color:#cfc4ff;font-weight:600;margin-top:3px}
.card p{font-size:13px;color:var(--muted);line-height:1.45;margin-top:6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card .go{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.06);border:1px solid var(--line)}
.card .go svg{width:16px;height:16px}
.card .off{position:absolute;top:10px;right:12px;font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--warn)}
.note{margin-top:26px;display:flex;gap:10px;align-items:flex-start;color:var(--muted);font-size:13px;line-height:1.5;padding:14px 16px;border-radius:16px;border:1px dashed var(--line)}
.note svg{width:18px;height:18px;flex:none;margin-top:1px;color:#cfc4ff}
.note a{color:#e3c8ff;font-weight:700}
.wa-direct{margin-top:14px;display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:18px;background:rgba(37,211,102,.1);border:1px solid rgba(37,211,102,.4)}
.wa-direct:active{transform:scale(.99)}
.wa-direct .ic{width:44px;height:44px;border-radius:50%;background:#25d366;color:#fff;display:grid;place-items:center;flex:none}
.wa-direct .ic svg{width:24px;height:24px}
.wa-direct .tx{flex:1;min-width:0}.wa-direct b{display:block;font-size:15.5px}.wa-direct small{display:block;color:var(--muted);font-size:13px;line-height:1.4;margin-top:2px}
.wa-direct .arr svg{width:18px;height:18px;color:#7be3a6}
/* app view */
.stage{position:fixed;z-index:10;left:0;right:0;bottom:0;top:calc(var(--hh) + env(safe-area-inset-top));background:#000;display:none}
.stage.on{display:block}
/* App open: lay the page out like a normal full-height web app (header + app in the page flow, nothing
   pinned with position:fixed), which is how the apps behave on their own in iPhone Safari. */
.pindeck{display:inline-flex;align-items:center;gap:7px;margin:14px auto 0;padding:7px 13px;border-radius:999px;background:rgba(255,200,87,.1);border:1px solid rgba(255,200,87,.4);color:#ffd88a;font-size:13px;font-weight:800}
.pindeck svg{width:16px;height:16px}
.deckc.lp .dk-btns .dk-open{flex:1}
@media(min-width:700px){.deckc.lp{display:block}.deckc.lp .dk-thumb{margin:12px 0 0}}
#pinform .wa-direct{margin-top:16px}
#decks{display:grid;gap:12px;margin:0 0 16px}
.deckc{position:relative;border-radius:22px;padding:16px;background:linear-gradient(#15121f,#15121f) padding-box,linear-gradient(120deg,#ffc857,#d63bff 55%,#5b5bff) border-box;border:1.5px solid transparent;box-shadow:0 18px 40px -22px rgba(214,59,255,.7);overflow:hidden}
.dk-tag{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:linear-gradient(90deg,#ffc857,#ff8a3d);color:#1a1206;font-size:11px;font-weight:900;letter-spacing:.08em;text-transform:uppercase}
.deckc h3{font-family:Sora,sans-serif;font-size:19px;letter-spacing:-.01em;margin:10px 0 4px;line-height:1.2}
.deckc p{color:var(--muted);font-size:14px;line-height:1.45;margin:0}
.dk-thumb{display:block;margin:12px 0 0;border-radius:12px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.1);background:#fff1;cursor:pointer;position:relative}
.dk-thumb img{display:block;width:100%;height:auto}
.dk-thumb b{position:absolute;right:8px;bottom:8px;padding:4px 9px;border-radius:999px;background:rgba(8,8,15,.8);font-size:11.5px;font-weight:800;color:#fff}
.dk-btns{display:flex;gap:8px;margin-top:12px}
.dk-open,.dk-app{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:48px;padding:0 10px;border-radius:14px;font:800 14.5px Manrope,system-ui,sans-serif;cursor:pointer;border:0;white-space:nowrap}
.dk-btns .dk-open{flex:1.5}
.dk-open{background:linear-gradient(110deg,#ffc857,#ff8a3d);color:#1a1206;box-shadow:0 12px 26px -14px rgba(255,170,60,.9)}
.dk-open svg,.dk-app svg{width:18px;height:18px}
.dk-app{background:rgba(255,255,255,.07);color:#fff;border:1px solid var(--line)}
.deckbtn{gap:6px;background:linear-gradient(110deg,#ffc857,#ff8a3d)!important;color:#1a1206!important;border:0!important;font-weight:800}
.deckbtn svg{width:16px;height:16px}
@media(max-width:420px){.dhd.hasdeck a.hbtn.icon{display:none}}
.deckv{position:fixed;inset:0;z-index:120;background:#08080f;display:flex;flex-direction:column}
.deckv[hidden]{display:none}
.dv-h{flex:none;display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--line);background:rgba(8,8,15,.95)}
.dv-x{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid var(--line);color:#fff;display:grid;place-items:center;cursor:pointer;flex:none}
.dv-x svg{width:18px;height:18px}
.dv-t{flex:1;min-width:0}.dv-t b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dv-t small{color:var(--muted);font-size:12.5px;font-weight:700}
.dv-dl{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 12px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:#fff;text-decoration:none;font-weight:800;font-size:13px}
.dv-dl svg{width:16px;height:16px}
.dv-b{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px 12px 90px;display:flex;flex-direction:column;align-items:center;gap:12px;overscroll-behavior:contain}
.dv-b img,.dk-thumb img,.dw-c img{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;pointer-events:none}
.dk-thumb{-webkit-touch-callout:none}
.dv-b img{width:100%;max-width:1100px;height:auto;border-radius:10px;background:#16161f;box-shadow:0 10px 30px -16px rgba(0,0,0,.9);display:block}
.dv-rot{position:absolute;left:50%;top:70px;transform:translateX(-50%);padding:8px 14px;border-radius:999px;background:rgba(27,24,48,.95);border:1px solid rgba(207,196,255,.4);font-size:12.5px;font-weight:700;white-space:nowrap;opacity:0;transition:opacity .3s;pointer-events:none}
.dv-rot.on{opacity:1}
.dv-f{position:absolute;left:0;right:0;bottom:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(8,8,15,.95) 40%);display:flex;justify-content:center}
.dv-go{height:48px;padding:0 22px;border-radius:14px;border:0;background:linear-gradient(110deg,#5b5bff,#d63bff);color:#fff;font:800 15px Manrope,system-ui,sans-serif;cursor:pointer;box-shadow:0 12px 26px -14px rgba(214,59,255,.9);min-width:min(320px,100%)}
.dwel{position:fixed;inset:0;z-index:110;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;padding:12px}
.dwel[hidden]{display:none}
.dw-c{width:100%;max-width:440px;border-radius:24px;padding:18px;background:linear-gradient(#15121f,#15121f) padding-box,linear-gradient(120deg,#ffc857,#d63bff 55%,#5b5bff) border-box;border:1.5px solid transparent;display:flex;flex-direction:column;gap:10px;margin-bottom:env(safe-area-inset-bottom)}
.dw-c .dk-tag{align-self:flex-start}
.dw-c h2{font-family:Sora,sans-serif;font-size:20px;margin:2px 0 0;line-height:1.2}
.dw-c p{color:var(--muted);font-size:14px;margin:0;line-height:1.45}
.dw-c img{width:100%;border-radius:12px;box-shadow:0 0 0 1px rgba(255,255,255,.1)}
.dw-c img:not([src]){display:none}
.dw-c .dk-app,.dw-c .dk-open{flex:none;width:100%}
@media(min-width:700px){.dwel{align-items:center}}
@media(min-width:700px){.deckc{display:grid;grid-template-columns:1fr 300px;column-gap:20px;align-items:start}.deckc>*{grid-column:1}.deckc .dk-tag{justify-self:start}.deckc .dk-thumb{grid-column:2;grid-row:1/span 4;margin:0;align-self:center}}
body.appmode{height:100%;overflow:hidden;display:flex;flex-direction:column}
body.appmode .hd{position:relative;flex:none}
body.appmode .stage{position:relative;top:auto;left:auto;right:auto;bottom:auto;flex:1 1 auto;min-height:0}
body.appmode .glow{display:none}
body.appmode .hd{transition:margin-top .35s cubic-bezier(.32,.72,0,1)}body.appfull .ft-tab,body.appfull .ft-card{display:none!important}
.stage iframe{display:block;width:100%;height:100%;border:0;background:#fff}
.stage .dev{width:100%;height:100%}
@media(min-width:900px){
 .stage.phone{background:radial-gradient(60% 50% at 50% 0%,rgba(91,91,255,.18),transparent 70%),var(--bg);display:none;align-items:center;justify-content:center;padding:22px}
 .stage.phone.on{display:flex}
 .stage.phone .dev{width:auto;height:100%;max-height:900px;aspect-ratio:430/900;border-radius:44px;padding:12px;background:#111118;box-shadow:0 0 0 1px rgba(255,255,255,.08),0 40px 90px -30px rgba(0,0,0,.9),0 0 80px -30px rgba(214,59,255,.35)}
 .stage.phone iframe{border-radius:33px}
}
.viewsw{display:none}
.autoopen #pinform{visibility:hidden}.autold{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;background:#07070c}.autold .lg{display:flex;align-items:center;gap:8px}.autold .lg svg{height:24px;width:auto;display:block}.autold .lg>span{display:inline;font-size:25px}.autold i{width:26px;height:26px;border-radius:50%;border:3px solid rgba(255,255,255,.15);border-top-color:#c86bff;animation:aspin .8s linear infinite}@keyframes aspin{to{transform:rotate(360deg)}}
.dhd .brand{margin-right:auto}.dtag{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);font:600 11.5px/1 Manrope,sans-serif;color:#cfc4ff;white-space:nowrap}.dtag i{width:6px;height:6px;border-radius:50%;background:#3ddc84;box-shadow:0 0 6px #3ddc84}.dtag b{color:#fff;font-weight:700}
.dhd{gap:8px}.dhd .hbtn.wa{background:#25d366;color:#fff;box-shadow:0 6px 18px -8px rgba(37,211,102,.8)}.dhd .hbtn.wa svg{width:18px;height:18px}@media(max-width:560px){.dhd .hbtn.wa{width:38px;padding:0;justify-content:center}.dhd .hbtn.wa span{display:none}.dhd .timer{min-width:0;padding:5px 8px}.dhd .timer small{display:none}.dhd .timer b{margin-top:0;font-size:14px;white-space:nowrap}.dhd .dtag{padding:0 8px;gap:5px}}@media(max-width:370px){.dhd .lg>span{display:none}}
@media(min-width:900px){.viewsw{display:inline-flex}}body.touchfull .viewsw{display:none!important}
/* clean preview (links.clean): one slim bar, "SMR Digital Preview" + Website | App switch, nothing else */
body.clean{--hh:44px}
.chd{gap:10px;background:#0b0b12;-webkit-backdrop-filter:none;backdrop-filter:none}
.chd::after{opacity:.3}
.cbrand{display:flex;align-items:center;gap:6px;margin-right:auto;min-width:0;white-space:nowrap}
.cbrand svg{height:13px;width:auto;display:block;flex:none}
.cbrand .cd{font:300 15px/1.35 Poppins,sans-serif;padding-bottom:.15em;margin-bottom:-.15em;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.cbrand .cp{font:600 11.5px/1 Manrope,sans-serif;color:var(--muted);margin-left:3px;padding-left:8px;border-left:1px solid rgba(255,255,255,.14)}
.vsw{position:relative;display:grid;grid-template-columns:1fr 1fr;padding:2px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);flex:none}
.vsw button{position:relative;z-index:1;height:30px;min-width:72px;padding:0 12px;border-radius:999px;font:700 12.5px/1 Manrope,sans-serif;color:#b4b4ca;transition:color .25s}
.vsw button[aria-pressed=true]{color:#fff}
.vsw i{position:absolute;z-index:0;top:2px;bottom:2px;left:2px;width:calc(50% - 2px);border-radius:999px;background:var(--grad);transition:transform .32s cubic-bezier(.32,.72,0,1)}
.vsw.app i{transform:translateX(100%)}
@media(prefers-reduced-motion:reduce){.vsw i{transition:none}}
@media(max-width:360px){.cbrand .cd{display:none}.vsw button{min-width:64px;padding:0 9px}}
body.clean .stage.cweb{overflow:hidden}
body.clean .stage.cweb .dev{transform-origin:0 0}
body.clean .stage.capp{background:#0b0b12}
body.clean .stage.capp .dev{width:min(440px,100%);margin:0 auto;border-left:1px solid rgba(255,255,255,.08);border-right:1px solid rgba(255,255,255,.08)}
body.clean .center{padding-top:calc(var(--hh) + 30px)}
.cpanel h1{margin-top:14px}.cpanel .pinapps img{width:96px;height:96px;border-radius:22px}

/* tips */
.pinapps{display:flex;flex-wrap:wrap;justify-content:center;gap:12px 10px;margin:16px auto 0;max-width:360px}
.pinapps span{display:flex;flex-direction:column;align-items:center;gap:6px;width:66px}
.pinapps img{width:52px;height:52px;border-radius:14px;object-fit:cover;box-shadow:0 0 0 1px rgba(255,255,255,.1),0 8px 20px -10px rgba(0,0,0,.8)}
.pinapps small{font-size:11px;font-weight:700;color:var(--muted);line-height:1.2;text-align:center}
@keyframes up{from{opacity:0;transform:translateY(10px)}}
/* App features: a tab hanging under the header, the card folds up into it */
.ftour{position:fixed;z-index:40;left:50%;top:calc(var(--hh) + env(safe-area-inset-top));transform:translateX(-50%);display:none;flex-direction:column;align-items:center;width:min(290px,calc(100vw - 40px));pointer-events:none}
.ftour.show{display:flex}
.ft-tab{pointer-events:auto;display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 12px 1px;border-radius:0 0 14px 14px;background:rgba(20,18,36,.88);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(214,59,255,.4);border-top:0;color:#e9dfff;font-size:11.5px;font-weight:800;letter-spacing:.04em;box-shadow:0 8px 18px -10px rgba(0,0,0,.7);animation:tabin .35s ease}
.ft-tab .sp{color:#e48bff}
.ft-tab .chev{width:14px;height:14px;transition:transform .3s}
.ftour.open .ft-tab .chev{transform:rotate(180deg)}
@keyframes tabin{from{transform:translateY(-100%)}}
.ft-card{pointer-events:auto;width:100%;margin-top:6px;padding:10px 11px 9px;border-radius:14px;font-size:12.5px;line-height:1.4;background:rgba(14,14,26,.66);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(214,59,255,.3);box-shadow:0 8px 24px -10px rgba(0,0,0,.6);transform-origin:top center;transform:translateY(-14px) scale(.92);opacity:0;visibility:hidden;transition:transform .3s cubic-bezier(.2,.8,.2,1),opacity .25s,visibility 0s .3s}
.ftour.open .ft-card{transform:none;opacity:1;visibility:visible;transition:transform .3s cubic-bezier(.2,.8,.2,1),opacity .25s,visibility 0s}
.ft-card .tt{display:flex;justify-content:space-between;align-items:center;font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;font-weight:800;color:#cfc4ff;margin-bottom:4px}
.ft-card .tt button{width:26px;height:26px;margin:-6px -6px -6px 0;border-radius:50%;display:grid;place-items:center}
.ft-card .tt svg{width:15px;height:15px}
.ft-card .row{display:flex;justify-content:flex-end;gap:6px;margin-top:7px}
.ft-card .row button{padding:5px 10px;font-size:12px;border-radius:9px;font-weight:700;border:1px solid var(--line)}
.ft-card .row .nx{background:var(--grad);border:0;color:#fff}
.timer.owner{border-color:rgba(61,220,151,.45);background:rgba(61,220,151,.08)}.timer.owner b{color:#7ff0bd;font-size:13px}
.toast{position:fixed;z-index:70;left:50%;top:calc(var(--hh) + env(safe-area-inset-top) + 12px);transform:translate(-50%,-20px);opacity:0;pointer-events:none;padding:12px 16px;border-radius:14px;background:#2a1420;border:1px solid rgba(255,84,112,.6);color:#ffd7de;font-weight:700;font-size:14px;transition:.3s;width:max-content;max-width:calc(100vw - 24px);text-align:center}
.toast.on{opacity:1;transform:translate(-50%,0)}
/* pin + expired + landing */
.center{min-height:100%;display:flex;align-items:center;justify-content:center;padding:calc(30px + env(safe-area-inset-top)) 20px calc(30px + env(safe-area-inset-bottom));position:relative}
.panel{width:100%;max-width:420px;text-align:center;position:relative}
.panel .big{display:flex;flex-direction:column;align-items:center;gap:8px;margin-bottom:28px}
.panel .big small{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);font-weight:700}
.panel .big .lg{display:flex;align-items:center;gap:8px}
.panel .big svg{height:26px;width:auto}
.panel .big span{font-family:Poppins,sans-serif;font-weight:300;font-size:27px;line-height:1.25;padding-bottom:.15em;margin-bottom:-.15em;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.panel h1{font-size:clamp(24px,7vw,32px)}
.panel .lead{margin:0 auto}
.pinbox{margin:26px auto 0;display:flex;gap:8px;justify-content:center;position:relative}
.pinbox span{width:46px;height:58px;border-radius:14px;border:1px solid var(--line);background:rgba(255,255,255,.04);display:grid;place-items:center;font-family:Sora,sans-serif;font-size:24px;font-weight:700;transition:border-color .2s,background .2s}
.pinbox.n4{gap:12px}.pinbox.n4 span{width:60px;height:68px;font-size:30px;border-radius:16px}
.pinbox span.f{border-color:rgba(214,59,255,.55);background:rgba(214,59,255,.08)}
.pinbox span.cur{border-color:#cfc4ff;box-shadow:0 0 0 3px rgba(207,196,255,.15)}
.pinbox input{position:absolute;inset:0;width:100%;height:100%;opacity:.01;font-size:16px;letter-spacing:40px;color:transparent;caret-color:transparent;background:transparent;border:0;outline:0}
.err{min-height:22px;margin-top:14px;color:#ff9db0;font-weight:600;font-size:14px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;height:52px;border-radius:16px;font-weight:800;font-size:15.5px;margin-top:8px}
.btn.pri{background:var(--grad);color:#fff;box-shadow:0 12px 30px -12px rgba(214,59,255,.8)}
.btn.pri[disabled]{opacity:.5}
.btn.sec{border:1px solid var(--line);background:rgba(255,255,255,.04)}
.btn svg{width:19px;height:19px}
.small{margin-top:18px;font-size:13.5px;color:var(--muted)}
.small a{color:#e3c8ff;font-weight:700}
.clock{width:72px;height:72px;margin:0 auto 18px;border-radius:22px;display:grid;place-items:center;background:rgba(255,84,112,.1);border:1px solid rgba(255,84,112,.35);color:#ff9db0}
.clock svg{width:34px;height:34px}
#expired{position:fixed;inset:0;z-index:100;background:var(--bg);overflow:auto;display:none}
#expired.on{display:flex}
@media print{body *{display:none!important}body::after{content:"SMR Digital demos are not available to print.";display:block;padding:40px;font:16px sans-serif}}
</style>
</head>
<body<?= $preview ? ' class="owner"' : ($autoOpen ? ' class="autoopen"' : ($clean ? ' class="clean"' : '')) ?>>
<?php if ($autoOpen): ?><div class="autold" id="autold"><span class="lg"><?= $mark ?><span>Digital</span></span><i></i></div><?php endif; ?>
<div class="glow"></div>

<?php if ($view === 'showroom' && $clean): ?>
<header class="hd chd" id="hd">
  <span class="cbrand"><?= $mark ?><span class="cd">Digital</span><span class="cp">Preview</span></span>
  <div class="vsw" id="vsw" role="group" aria-label="Choose the view"><i></i><button type="button" data-v="web" aria-pressed="false">Website</button><button type="button" data-v="app" aria-pressed="false">App</button></div>
  <span id="timer" hidden><b id="clock"></b></span><button id="deckbtn" type="button" hidden></button><button id="viewsw" type="button" hidden></button>
</header>
<main id="home" style="display:none"><div id="grid"></div></main>
<?php elseif ($view === 'showroom' && $direct): $dd = $demos[0] ?? null; ?>
<header class="hd dhd" id="hd">
  <a class="brand" href="<?= h(MAIN_SITE) ?>" target="_blank" rel="noopener" aria-label="SMR Digital website">
    <span class="lg"><?= $mark ?><span>Digital</span></span>
  </a>
  <span class="dtag"><i></i>Demo<?php if ($dd): ?><b id="dver">v<?= h($dd['ver']) ?></b><?php endif; ?></span>
  <div class="timer" id="timer" role="timer" aria-live="off"<?= $expires > now() + 50 * 365 * 86400 ? ' style="display:none"' : '' ?>><small>Ends in</small><b id="clock">--:--</b></div>
  <button class="hbtn deckbtn" id="deckbtn" type="button" hidden aria-label="Open the features presentation"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/></svg><span>Slides</span></button>
  <button class="hbtn icon viewsw" id="viewsw" type="button" title="Switch phone / full width" aria-label="Switch phone or full width view"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg></button>
  <a class="hbtn icon" href="<?= h(MAIN_SITE) ?>" target="_blank" rel="noopener" title="SMR Digital website" aria-label="SMR Digital website"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5a14.5 14.5 0 0 1 0 19M12 2.5a14.5 14.5 0 0 0 0 19"/></svg></a>
  <a class="hbtn wa" href="<?= h($waHelp) ?>" target="_blank" rel="noopener" aria-label="WhatsApp SMR Digital"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg><span>WhatsApp</span></a>
</header>
<main id="home" style="display:none"><div id="grid"></div></main>
<?php elseif ($view === 'showroom'): ?>
<header class="hd" id="hd">
  <a class="brand" href="#" data-home aria-label="All demos">
    <small>Designed &amp; Built by</small>
    <span class="lg"><?= $mark ?><span>Digital</span></span>
  </a>
  <?php if ($preview): ?>
  <button class="hbtn icon" id="apprefresh" type="button" aria-label="Reload this app" title="Reload this app"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button>
  <a class="hbtn homebtn" href="/demo-admin/#demos"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>Home</a>
  <?php else: ?>
  <div class="timer" id="timer" role="timer" aria-live="off"<?= $expires > now() + 50 * 365 * 86400 ? ' style="display:none"' : '' ?>>
    <small>Session expires in</small><b id="clock">--:--</b>
  </div>
  <?php endif; ?>
  <button class="hbtn all" data-home type="button" aria-label="All demos">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>
    <span class="lbl-long">All Demos</span><span class="lbl-short">All</span>
  </button>
  <button class="hbtn icon viewsw" id="viewsw" type="button" title="Switch phone / full width" aria-label="Switch phone or full width view">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>
  </button>
  <button class="hbtn icon" id="menubtn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="menu">
    <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>
  </button>
  <a class="hbtn exit" href="<?= $preview ? '/demo-admin/' : h(MAIN_SITE) ?>"><?= $preview ? 'Admin' : 'Exit' ?></a>
</header>
<nav class="menu" id="menu" aria-label="Demo menu">
  <button type="button" data-home><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>All Demos</button>
  <button type="button" id="deckmenu" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/></svg>Features presentation</button>
  <button type="button" id="tipsbtn"<?= $tips ? '' : ' style="display:none"' ?>><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.3 2.4c-.5.2-.8.7-.8 1.2v.4M12 17h.01"/></svg>Show this app's features</button>
  <hr>
  <a href="<?= $preview ? '/demo-admin/' : h(MAIN_SITE) ?>"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H4"/></svg><?= $preview ? 'Back to SMR Admin' : 'Exit demo' ?></a>
</nav>

<main id="home">
  <span class="eyebrow"><i></i><?= $preview ? 'Owner view · all demos' : 'Private preview' ?></span>
  <?php if ($preview): ?>
  <h1>Your <em>demo apps</em></h1>
  <p class="lead">Tap any app to open it, then <b>All Demos</b> to come back. No PIN and no time limit here.
  <?php else: ?>
  <?php $one = count($demos) === 1; ?>
  <h1><?= $one ? 'Your app <em>preview</em>' : 'Apps shared <em>with you</em>' ?></h1>
  <p class="lead"><?= $one ? 'Tap the app below to explore it.' : 'Tap any app below to explore it.' ?> Whether it's being built for you or it's an example of our work, it's a feel for what's possible. Use <b>All Demos</b> at the top to come back here.
  <?php endif; ?></p>
  <div id="decks"></div>
  <div class="grid" id="grid"></div>
  <div class="note">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/></svg>
    <span>Everything runs on sample data, so press any button you like. Some apps open already signed in to a demo account, so you can see all the features.</span>
  </div>
  <?php if (!$preview): ?>
  <a class="wa-direct" href="https://wa.me/<?= WHATSAPP ?>" target="_blank" rel="noopener">
    <span class="ic"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 1.9 1.1.9 2 1.2 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.4z"/></svg></span>
    <span class="tx"><b>Message me on WhatsApp</b><small>Questions or want to go ahead? Chat to Summar at SMR Digital directly.</small></span>
    <span class="arr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span>
  </a>
  <?php endif; ?>
</main>

<?php endif; ?>
<?php if ($view === 'showroom'): ?>
<div class="deckv" id="deckv" role="dialog" aria-modal="true" aria-label="Features presentation" hidden>
  <div class="dv-h">
    <button class="dv-x" id="dvx" type="button" aria-label="Close the presentation"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="dv-t"><b id="dvt">Features presentation</b><small id="dvn"></small></div>
  </div>
  <div class="dv-b" id="dvb"></div>
  <div class="dv-rot" id="dvrot">Turn your phone sideways for bigger slides</div>
  <div class="dv-f"><button class="dv-go" id="dvgo" type="button"></button></div>
</div>
<div class="dwel" id="dwel" hidden><div class="dw-c">
  <span class="dk-tag">Start here</span>
  <h2 id="dwh">Features presentation</h2>
  <p id="dwp"></p>
  <img id="dwimg" alt="">
  <button class="dk-open" id="dwopen" type="button">Open presentation</button>
  <button class="dk-app" id="dwapp" type="button"></button>
</div></div>
<div class="stage" id="stage"><div class="dev"><iframe id="frame" title="Demo app" allow="geolocation; camera; clipboard-write; fullscreen" referrerpolicy="same-origin"></iframe></div></div>

<div class="ftour" id="ftour">
  <button class="ft-tab" id="tipmini" type="button" aria-expanded="false" aria-controls="tip"><span class="sp">✦</span>App features<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>
  <div class="ft-card tip" id="tip" role="region" aria-live="polite" aria-label="App features">
    <div class="tt"><span id="tipn">Feature 1 of 1</span><button type="button" id="tipx" aria-label="Collapse"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg></button></div>
    <div id="tipt"></div>
    <div class="row"><button type="button" id="tipskip">Hide</button><button type="button" class="nx" id="tipnext">Next</button></div>
  </div>
</div>
<div class="toast" id="toast" role="alert"></div>
<?php endif; ?>

<?php if ($view === 'pin'): ?>
<?php if ($clean): ?><header class="hd chd"><span class="cbrand"><?= $mark ?><span class="cd">Digital</span><span class="cp">Preview</span></span></header><?php endif; ?>
<div class="center">
  <form class="panel<?= $clean ? ' cpanel' : '' ?>" id="pinform" autocomplete="off">
    <?php if ($clean): ?>
    <div class="pinapps"><?php foreach ($pinApps as $pa): ?><span><img src="<?= h($pa['icon']) ?>" alt="" width="96" height="96" draggable="false"></span><?php endforeach; ?></div>
    <h1><?= h($pinApps[0]['name'] ?? 'App preview') ?></h1>
    <?php else: ?>
    <div class="big"><small>Designed &amp; Built by</small><span class="lg"><?= $mark ?><span>Digital</span></span></div>
    <span class="eyebrow"><i></i>Private preview</span>
    <h1><?= count($pinApps) === 1 ? 'Your app <em>preview</em>' : 'Your app <em>previews</em>' ?></h1>
    <?php endif; ?>
    <?php if ($pinApps && !$clean): ?>
    <p class="lead"><?= count($pinApps) === 1 ? 'Shared with you by SMR Digital:' : 'The ' . count($pinApps) . ' apps shared with you by SMR Digital:' ?></p>
    <div class="pinapps"><?php foreach ($pinApps as $pa): ?><span><img src="<?= h($pa['icon']) ?>" alt="" width="52" height="52" draggable="false"><small><?= h($pa['name']) ?></small></span><?php endforeach; ?></div>
    <?php if ($pinDeck && !$noPin): ?><p class="pindeck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/></svg>Includes a features presentation</p><?php endif; ?>
    <?php endif; ?>
    <?php if ($noPin): ?>
    <p class="lead" style="margin-top:14px"><?= $clean ? 'Tap <b>Open</b> to start.' : 'Tap <b>Enter</b> to start. This link was made just for you.' ?></p>
    <div class="err" id="err" role="alert"></div>
    <button class="btn pri" id="go" type="submit" style="margin-top:18px"><?= $clean ? 'Open' : 'Enter' ?></button>
    <?php foreach ($pinDecks as $pdk): $web = preg_match('/website/i', $pdk['tagline'] . ' ' . $pdk['name']) && !preg_match('/\bapp\b/i', $pdk['tagline']); ?>
    <div class="deckc lp" style="margin-top:18px;text-align:left">
      <span class="dk-tag"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/></svg>Slides for you</span>
      <h3><?= h($pdk['title'] !== '' ? $pdk['title'] : $pdk['name'] . ' presentation') ?></h3>
      <p>There are some slides for you: a breakdown of all the new <?= $web ? 'website' : 'app' ?> features and the benefits for your business. Have a look through them, then tap Enter.</p>
      <a class="dk-thumb" data-lpdeck="<?= h($pdk['slug']) ?>"><img src="/demo/deck.php?s=<?= h(rawurlencode($pdk['slug'])) ?>&p=1&k=<?= h(rawurlencode($token)) ?>&v=<?= (int) $pdk['v'] ?>" alt="First slide" draggable="false"><b><?= (int) $pdk['pages'] ?> slides</b></a>
      <div class="dk-btns"><button class="dk-open" type="button" data-lpdeck="<?= h($pdk['slug']) ?>"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/></svg>Open the slides</button></div>
    </div>
    <?php endforeach; ?>
    <?php if (!$clean): ?>
    <a class="wa-direct" style="text-align:left" href="https://wa.me/<?= WHATSAPP ?>" target="_blank" rel="noopener">
      <span class="ic"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2z"/></svg></span>
      <span class="tx"><b>Message me on WhatsApp</b><small>Questions or want to go ahead? Chat to Summar at SMR Digital directly.</small></span>
    </a>
    <p class="small">Some apps open signed in to a demo account, so you can see all the features.</p>
    <?php endif; ?>
    <?php else: ?>
    <p class="lead" style="margin-top:14px">Enter the <?= $pinLen ?>-digit PIN that came with your link to open <?= count($pinApps) === 1 ? 'it' : 'them' ?>. This link was made just for you.</p>
    <p class="small" style="margin-top:6px">Some apps open signed in to a demo account, so you can see all the features.</p>
    <label class="pinbox n<?= $pinLen ?>" id="pinbox" for="pin">
      <?= str_repeat('<span></span>', $pinLen) ?>
      <input id="pin" name="pin" inputmode="numeric" pattern="[0-9]*" maxlength="<?= $pinLen ?>" autocomplete="one-time-code" aria-label="<?= $pinLen ?>-digit PIN" autofocus>
    </label>
    <div class="err" id="err" role="alert"></div>
    <button class="btn pri" id="go" type="submit" disabled>Open</button>
    <?php if (!$clean): ?><p class="small">Your session starts as soon as the PIN is accepted. No PIN? <a href="<?= h($waAsk) ?>" target="_blank" rel="noopener">Request one</a></p><?php endif; ?>
    <?php endif; ?>
  </form>
</div>
<?php if ($pinDecks): ?>
<div class="deckv" id="deckv" role="dialog" aria-modal="true" aria-label="Slides" hidden>
  <div class="dv-h">
    <button class="dv-x" id="dvx" type="button" aria-label="Close the slides"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="dv-t"><b id="dvt">Slides</b><small id="dvn"></small></div>
  </div>
  <div class="dv-b" id="dvb"></div>
  <div class="dv-rot" id="dvrot">Turn your phone sideways for bigger slides</div>
  <div class="dv-f"><button class="dv-go" id="dvgo" type="button">Enter</button></div>
</div>
<script>
(function(){var D=<?= json_encode(array_column($pinDecks, null, 'slug'), JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>,K=<?= json_encode($token) ?>;
var $=function(i){return document.getElementById(i)},dv=$('deckv'),dvb=$('dvb'),rt;
var src=function(d,n,q){return '/demo/deck.php?s='+encodeURIComponent(d.slug)+'&k='+encodeURIComponent(K)+(q||'&p='+n)+'&v='+d.v};
var open=function(slug){var d=D[slug];if(!d)return;var n=d.pages,h='';for(var i=1;i<=n;i++)h+='<img src="'+src(d,i)+'" alt="Slide '+i+'" data-n="'+i+'"'+(i>2?' loading="lazy"':'')+' style="aspect-ratio:'+d.ratio+'" draggable="false">';
  dvb.innerHTML=h;dvb.scrollTop=0;$('dvt').textContent=d.title||(d.name+' slides');$('dvn').textContent='Slide 1 of '+n;
  dv.hidden=false;document.body.style.overflow='hidden';
  dvb.onscroll=function(){var ims=dvb.querySelectorAll('img'),top=dvb.getBoundingClientRect().top+dvb.clientHeight*.35,k=1;for(var i=0;i<ims.length;i++)if(ims[i].getBoundingClientRect().top<=top)k=i+1;if(dvb.scrollTop+dvb.clientHeight>=dvb.scrollHeight-4)k=ims.length;$('dvn').textContent='Slide '+k+' of '+n};
  var r=$('dvrot');clearTimeout(rt);r.classList.toggle('on',d.ratio>1.2&&innerHeight>innerWidth&&innerWidth<700);rt=setTimeout(function(){r.classList.remove('on')},4500)};
var close=function(){dv.hidden=true;dvb.innerHTML='';document.body.style.overflow=''};
document.addEventListener('click',function(e){var b=e.target.closest('[data-lpdeck]');if(b){e.preventDefault();open(b.getAttribute('data-lpdeck'))}});
$('dvx').addEventListener('click',close);document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!dv.hidden)close()});
$('dvgo').addEventListener('click',function(){close();var g=$('go');if(g)g.click()});
var pf=$('pinform');if(pf)pf.addEventListener('submit',function(){try{Object.keys(D).forEach(function(k){sessionStorage.setItem('smrDemoDeck:'+k,'1')})}catch(e){}},true);
})();
</script>
<?php endif; ?>
<?php endif; ?>

<?php if ($view === 'landing' || $view === 'invalid'): ?>
<div class="center">
  <div class="panel">
    <div class="big"><small>Designed &amp; Built by</small><span class="lg"><?= $mark ?><span>Digital</span></span></div>
    <span class="eyebrow"><i></i>Private demos</span>
    <h1><?= $view === 'invalid' ? 'This link is <em>not valid</em>' : 'SMR Digital <em>demos</em>' ?></h1>
    <p class="lead"><?= $view === 'invalid' ? 'Please check the link you were sent, or ask SMR Digital for a new one.' : 'The demo showroom is private. Open it from the link and PIN SMR Digital sent you.' ?></p>
    <a class="btn pri" style="margin-top:26px" href="<?= h($waAsk) ?>" target="_blank" rel="noopener">Request a demo on WhatsApp</a>
    <a class="btn sec" href="<?= h(MAIN_SITE) ?>">Return to SMR Digital Website</a>
  </div>
</div>
<?php endif; ?>

<div id="expired" class="<?= $view === 'expired' || $view === 'removed' ? 'on' : '' ?>">
  <div class="center" style="width:100%">
    <div class="panel">
      <div class="big"><small>Designed &amp; Built by</small><span class="lg"><?= $mark ?><span>Digital</span></span></div>
      <div class="clock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2.5h6"/></svg></div>
      <h1 id="exph"><?= $view === 'removed' ? 'This Demo Link Has Been Removed' : 'Your Demo Session Has Expired' ?></h1>
      <p class="lead" id="expp"><?= $view === 'removed' ? 'This demo is no longer available on this link. Message SMR Digital and we will send you the latest one.' : 'Your access to the SMR Digital demos has ended. To continue exploring, please request a new PIN.' ?></p>
      <a class="btn pri" id="expa" style="margin-top:26px" href="<?= h($view === 'removed' ? $waHelp : $waRequest) ?>" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.1L4 20z"/></svg><span id="expb"><?= $view === 'removed' ? 'Message SMR Digital' : 'Request New PIN' ?></span></a>
      <a class="btn sec" href="<?= h(MAIN_SITE) ?>">Return to SMR Digital Website</a>
    </div>
  </div>
</div>

<script>
(function(){
var B=<?= json_encode($boot, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
var $=function(id){return document.getElementById(id)};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
var expiredOn=function(why){if(why==='none'){$('exph').textContent='This Demo Link Has Been Removed';$('expp').textContent='This demo is no longer available on this link. Message SMR Digital and we will send you the latest one.';$('expb').textContent='Message SMR Digital';$('expa').href=<?= json_encode($waHelp) ?>}var f=$('frame');if(f){f.src='about:blank';f.remove()}var t=$('ftour');if(t)t.classList.remove('show','open');$('expired').classList.add('on');document.body.classList.add('locked');stopped=true};
var stopped=B.view==='expired';
if(stopped)document.body.classList.add('locked');

/* Casual-copy deterrents for the showroom itself (inputs keep working). */
document.addEventListener('contextmenu',function(e){if(!(e.target.closest&&e.target.closest('input,textarea')))e.preventDefault()});
document.addEventListener('dragstart',function(e){if(e.target.tagName==='IMG')e.preventDefault()});

/* ---------- PIN screen ---------- */
if(B.view==='pin'&&!$('pin')){
  var go0=$('go'),err0=$('err'),busy0=false;
  $('pinform').addEventListener('submit',function(e){e.preventDefault();if(busy0)return;busy0=true;go0.disabled=true;go0.textContent='Opening…';err0.textContent='';
    fetch('/demo/api.php?a=redeem',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({token:B.token,pin:''})})
    .then(function(r){return r.json()})
    .then(function(j){if(j.ok){location.replace(location.pathname+location.search);return}
      if(j.error==='expired'||j.error==='used'){expiredOn();return}
      document.body.classList.remove('autoopen');var al=$('autold');if(al)al.remove();
      err0.textContent=j.error||'Something went wrong.';busy0=false;go0.disabled=false;go0.textContent='Open'})
    .catch(function(){document.body.classList.remove('autoopen');var al=$('autold');if(al)al.remove();err0.textContent='No connection. Please try again.';busy0=false;go0.disabled=false;go0.textContent='Open'})});
  if(B.auto){var f0=$('pinform');if(f0.requestSubmit)f0.requestSubmit();else f0.dispatchEvent(new Event('submit',{cancelable:true}))}
}
else if(B.view==='pin'){
  var pin=$('pin'),boxes=$('pinbox').querySelectorAll('span'),go=$('go'),err=$('err');
  var paint=function(){var N=boxes.length,v=pin.value.replace(/\D/g,'').slice(0,N);if(pin.value!==v)pin.value=v;
    boxes.forEach(function(b,i){b.textContent=v[i]?'•':'';b.classList.toggle('f',!!v[i]);b.classList.toggle('cur',i===v.length&&document.activeElement===pin)});
    go.disabled=v.length!==N;if(v.length===N&&!busy)submit()};
  var busy=false;
  var submit=function(){if(busy)return;busy=true;go.disabled=true;go.textContent='Checking…';err.textContent='';
    fetch('/demo/api.php?a=redeem',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({token:B.token,pin:pin.value})})
    .then(function(r){return r.json().then(function(j){return{s:r.status,j:j}})})
    .then(function(r){
      if(r.j.ok){go.textContent='Opening…';location.replace(location.pathname+location.search);return}
      if(r.j.error==='expired'||r.j.error==='used'){expiredOn();return}
      err.textContent=r.j.error||'Something went wrong.';pin.value='';busy=false;go.textContent='Open';paint();pin.focus()})
    .catch(function(){err.textContent='No connection. Please try again.';busy=false;go.textContent='Open';paint()})};
  pin.addEventListener('input',paint);pin.addEventListener('focus',paint);pin.addEventListener('blur',paint);
  $('pinform').addEventListener('submit',function(e){e.preventDefault();if(pin.value.length===boxes.length)submit()});
  paint();
}

/* ---------- Showroom ---------- */
if(B.view!=='showroom')return;
var demos=B.demos,bySlug={};demos.forEach(function(d){bySlug[d.slug]=d});
var grid=$('grid');
grid.innerHTML=demos.length?demos.map(function(d){return '<button class="card" type="button" data-open="'+esc(d.slug)+'" style="--acc:'+esc(d.accent||'#5b5bff')+'">'
  +'<img src="'+esc(d.icon)+'" alt="" width="66" height="66" draggable="false">'
  +'<span class="tx"><h3>'+esc(d.name)+'</h3><span class="tg">'+esc(d.tagline||'')+'</span><p>'+esc(d.description||'')+'</p></span>'
  +'<span class="go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span>'
  +(d.enabled===0?'<span class="off">Hidden</span>':'')+'</button>'}).join(''):'<p class="lead">No demos have been added to this link yet.</p>';


/* ---------- features presentation (deck) ---------- */
var SLIDES='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/></svg>';
var isWeb=function(d){return d&&/website/i.test((d.tagline||'')+' '+(d.name||''))&&!/\bapp\b/i.test(d.tagline||'')};
var what=function(d){return isWeb(d)?'website':'app'};
var deckSrc=function(d,n){return '/demo/deck.php?s='+encodeURIComponent(d.slug)+'&p='+n+'&v='+d.deck.v};
var withDeck=demos.filter(function(d){return d.deck});
var dkHome=$('decks');
if(dkHome&&withDeck.length){var many=withDeck.length>1;
  dkHome.innerHTML=withDeck.map(function(d){return '<div class="deckc"><span class="dk-tag">'+SLIDES.replace('<svg','<svg width="13" height="13"')+'Start here</span>'
    +'<h3>'+(many?esc(d.name)+' presentation':'Features presentation')+'</h3>'
    +'<p>Look here for a breakdown of all the new '+what(d)+' features and the benefits for your business.</p>'
    +'<a class="dk-thumb" data-deck="'+esc(d.slug)+'"><img src="'+esc(deckSrc(d,1))+'" alt="First slide of the presentation" loading="lazy" draggable="false"><b>'+d.deck.pages+' slides</b></a>'
    +'<div class="dk-btns"><button class="dk-open" type="button" data-deck="'+esc(d.slug)+'">'+SLIDES+'Open presentation</button><button class="dk-app" type="button" data-open="'+esc(d.slug)+'">Open '+what(d)+'</button></div></div>'}).join('');
  dkHome.addEventListener('click',function(e){var b=e.target.closest('[data-deck]');if(b){openDeck(b.getAttribute('data-deck'));return}var o=e.target.closest('[data-open]');if(o)location.hash='app='+o.getAttribute('data-open')});
}
var dv=$('deckv'),dvb=$('dvb'),dvOpen=null,dvObs=null,rotT;
var openDeck=function(slug){var d=bySlug[slug];if(!d||!d.deck)return;closeMenu();dvOpen=slug;
  $('dvt').textContent=d.name+' · Features presentation';
  var n=d.deck.pages,html='';for(var i=1;i<=n;i++)html+='<img src="'+esc(deckSrc(d,i))+'" alt="Slide '+i+'" data-n="'+i+'"'+(i>2?' loading="lazy"':'')+' style="aspect-ratio:'+d.deck.ratio+'" draggable="false">';
  dvb.innerHTML=html;dvb.scrollTop=0;$('dvn').textContent='Slide 1 of '+n;
  $('dvgo').textContent=current===slug?'Back to the '+what(d):'Open the '+what(d);
  dv.hidden=false;document.body.classList.add('locked');
  dvb.onscroll=function(){var ims=dvb.querySelectorAll('img'),top=dvb.getBoundingClientRect().top+dvb.clientHeight*.35,k=1;for(var i=0;i<ims.length;i++){if(ims[i].getBoundingClientRect().top<=top)k=i+1}if(dvb.scrollTop+dvb.clientHeight>=dvb.scrollHeight-4)k=ims.length;$('dvn').textContent='Slide '+k+' of '+n};
  var rot=$('dvrot');clearTimeout(rotT);rot.classList.toggle('on',d.deck.ratio>1.2&&window.innerHeight>window.innerWidth&&window.innerWidth<700);rotT=setTimeout(function(){rot.classList.remove('on')},4500);
  try{sessionStorage.setItem('smrDemoDeck:'+slug,'1')}catch(e){}
  if(!/deck=/.test(location.hash)&&!B.direct)history.pushState({deck:slug},'',location.pathname+location.search+'#deck='+slug)};
var closeDeck=function(goApp){if(!dvOpen)return;var sl=dvOpen;dvOpen=null;dv.hidden=true;dvb.innerHTML='';if(!current||!stage.classList.contains('on'))document.body.classList.remove('locked');
  if(/deck=/.test(location.hash)){if(goApp){location.replace(location.pathname+location.search+'#app='+sl)}else if(B.preview){location.href='/demo-admin/#demos'}else history.replaceState(null,'',location.pathname+location.search)}
  else if(goApp&&current!==sl)location.hash='app='+sl};
$('dvx').addEventListener('click',function(){closeDeck(false)});
$('dvgo').addEventListener('click',function(){closeDeck(true)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&dvOpen)closeDeck(false)});
var dm=$('deckmenu');if(dm)dm.addEventListener('click',function(){var d=current?bySlug[current]:withDeck[0];if(d&&d.deck)openDeck(d.slug)});
var deckUi=function(){if(dm)dm.hidden=!((current&&bySlug[current]&&bySlug[current].deck)||(!current&&withDeck.length))};
var db0=$('deckbtn');
if(B.direct&&withDeck.length){var d0=withDeck[0];db0.hidden=false;$('hd').classList.add('hasdeck');db0.addEventListener('click',function(){openDeck(d0.slug)});
  var seenDeck=false;try{seenDeck=sessionStorage.getItem('smrDemoDeck:'+d0.slug)==='1'}catch(e){}
  if(!seenDeck){$('dwh').textContent='There’s a presentation for you';$('dwp').textContent='Look here for a breakdown of all the new '+what(d0)+' features and the benefits for your business. Have a look through it, then explore the '+what(d0)+'.';
    $('dwimg').src=deckSrc(d0,1);$('dwopen').innerHTML=SLIDES+'Open presentation';$('dwapp').textContent='Go to the '+what(d0);$('dwel').hidden=false;
    var dw=function(){$('dwel').hidden=true;try{sessionStorage.setItem('smrDemoDeck:'+d0.slug,'1')}catch(e){}};
    $('dwopen').addEventListener('click',function(){dw();openDeck(d0.slug)});$('dwapp').addEventListener('click',dw)}}
var stage=$('stage'),frame=$('frame'),home=$('home'),current=null;
var phone=true;try{phone=localStorage.getItem('smrDemoView')!=='full'}catch(e){}
var touchDev=(function(){var q=function(x){try{return matchMedia(x).matches}catch(e){return false}},n=navigator,t=n.maxTouchPoints||0;return q('(pointer: coarse)')||q('(any-hover: none)')||(n.platform==='MacIntel'&&t>1)||(t>0&&!q('(any-pointer: fine)'))})();
var touchFull=function(){return touchDev&&!!current&&(B.touchFull||[]).indexOf(current)>=0};
var setPhone=function(){var tf=touchFull();stage.classList.toggle('phone',phone&&!tf&&!B.clean);document.body.classList.toggle('touchfull',tf)};setPhone();
/* clean preview: Website | App switch. Default App on touch devices, Website on desktop with a mouse.
   Website = the desktop website layout (scaled to fit when the screen is narrower than 1024px); App = the phone app on
   phones, the tablet app layout on tablets, a centred app column on desktop. The app reads data-mea-layout on the frame. */
var cleanMode=touchDev?'app':'web',cleanFit=function(){},setClean=function(){};
if(B.clean&&$('vsw')){
  var vsw=$('vsw'),dev=stage.querySelector('.dev');
  cleanFit=function(){var w=stage.clientWidth,h=stage.clientHeight;
    if(cleanMode==='web'&&w>0&&w<1024){var k=w/1280;dev.style.width='1280px';dev.style.height=(h/k)+'px';dev.style.transform='scale('+k+')'}
    else{dev.style.width='';dev.style.height='';dev.style.transform=''}};
  setClean=function(mode,reload){cleanMode=mode;vsw.classList.toggle('app',mode==='app');
    [].forEach.call(vsw.querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-v')===mode?'true':'false')});
    stage.classList.toggle('cweb',mode==='web');stage.classList.toggle('capp',mode==='app'&&!touchDev);
    if(mode==='web')frame.setAttribute('data-mea-layout','website');else if(touchDev)frame.setAttribute('data-mea-layout','app');else frame.removeAttribute('data-mea-layout');
    cleanFit();if(reload&&current)frame.src='/demo/run/'+encodeURIComponent(current)+'/?view='+mode+'&t='+Date.now()};
  vsw.addEventListener('click',function(e){var b=e.target.closest('button[data-v]');if(b&&b.getAttribute('data-v')!==cleanMode)setClean(b.getAttribute('data-v'),true)});
  addEventListener('resize',cleanFit);setClean(cleanMode,false);
}
$('viewsw').addEventListener('click',function(){phone=!phone;setPhone();try{localStorage.setItem('smrDemoView',phone?'phone':'full')}catch(e){}});

/* Each time an app is opened it starts from scratch (intro, empty basket). */
var fresh=function(){try{for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(k&&k.indexOf('smrDemo')!==0)localStorage.removeItem(k)}}catch(e){}
  try{for(var j=sessionStorage.length-1;j>=0;j--){var q=sessionStorage.key(j);if(q&&q.indexOf('smrTip')!==0)sessionStorage.removeItem(q)}}catch(e){}};
/* an app can ask for the whole screen (e.g. Inspire FM's full-screen player): the demo bar slides away until it's closed */
var setFull=function(on){var h=document.getElementById('hd');document.body.classList.toggle('appfull',!!on);if(h)h.style.marginTop=on?(-h.offsetHeight)+'px':''};
window.addEventListener('message',function(e){var d=e.data;if(!d||typeof d!=='object'||!frame||e.source!==frame.contentWindow)return;if('ifmPlayer' in d)setFull(d.ifmPlayer);else if('smrFull' in d)setFull(d.smrFull)});
if(frame)frame.addEventListener('load',function(){setFull(0)});
var show=function(slug){
  if(stopped)return;
  closeMenu();
  if(slug&&bySlug[slug]){
    if(current!==slug){fresh();frame.src='/demo/run/'+encodeURIComponent(slug)+'/';current=slug}setPhone();
    stage.classList.add('on');home.style.display='none';document.body.classList.add('locked','appmode');window.scrollTo(0,0);cleanFit();
    document.title=bySlug[slug].name+(B.clean?' Preview':' Demo - SMR Digital');
    startTips(slug,false);deckUi();
  }else{
    if(current){frame.src='about:blank';current=null}
    stage.classList.remove('on');home.style.display='';document.body.classList.remove('locked','appmode');setFull(0);
    document.title=<?= json_encode($pageTitle) ?>;hideTips();deckUi();
  }
};
var ar=$('apprefresh');if(ar)ar.addEventListener('click',function(){if(!current)return;var sl=current;fresh();frame.src='/demo/run/'+encodeURIComponent(sl)+'/?r='+Date.now();toast('Reloaded with the latest version',false)});
var route=function(){var dk=/deck=([a-z0-9-]+)/.exec(location.hash);if(dk&&!B.direct){if(dvOpen!==dk[1])openDeck(dk[1]);if(B.preview)return;show(null);return}if(dvOpen&&!B.direct){dvOpen=null;dv.hidden=true;dvb.innerHTML=''}if(B.direct){var d0=B.demos&&B.demos[0];if(d0&&current!==d0.slug)show(d0.slug);return}var m=/app=([a-z0-9-]+)/.exec(location.hash);if(B.preview&&!m){location.replace('/demo-admin/#demos');return}show(m?m[1]:null)};
grid.addEventListener('click',function(e){var c=e.target.closest('[data-open]');if(c)location.hash='app='+c.getAttribute('data-open')});
document.querySelectorAll('[data-home]').forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();if(B.preview){location.href='/demo-admin/#demos';return}if(location.hash)history.pushState(null,'',location.pathname+location.search);show(null)})});
window.addEventListener('hashchange',route);window.addEventListener('popstate',route);

/* menu */
var menu=$('menu')||document.createElement('nav'),mb=$('menubtn')||document.createElement('button');
var closeMenu=function(){menu.classList.remove('on');mb.setAttribute('aria-expanded','false')};
mb.addEventListener('click',function(e){e.stopPropagation();var on=menu.classList.toggle('on');mb.setAttribute('aria-expanded',on?'true':'false')});
document.addEventListener('click',function(e){if(!menu.contains(e.target)&&e.target!==mb)closeMenu()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu()});

/* guided tips */
var tip=$('tip'),tipI=0,tipList=[];
var seen=function(s){try{return sessionStorage.getItem('smrTip:'+s)==='1'}catch(e){return false}};
var markSeen=function(s){try{sessionStorage.setItem('smrTip:'+s,'1')}catch(e){}};
var ft=$('ftour'),mini=$('tipmini'),tipT;
var paintTip=function(){$('tipn').textContent='Feature '+(tipI+1)+' of '+tipList.length;$('tipt').textContent=tipList[tipI];$('tipnext').textContent=tipI===tipList.length-1?'Done':'Next'};
var autoT;var auto=function(){clearInterval(autoT);autoT=setInterval(function(){if(!ft.classList.contains('open')){clearInterval(autoT);return}if(tipI<tipList.length-1){tipI++;paintTip()}else{clearInterval(autoT);endTips()}},7500)};
var openTips=function(){paintTip();ft.classList.add('open');mini.setAttribute('aria-expanded','true');auto()};
var foldTips=function(){clearInterval(autoT);ft.classList.remove('open');mini.setAttribute('aria-expanded','false');if(current)markSeen(current)};
var hideTips=function(){clearTimeout(tipT);clearInterval(autoT);ft.classList.remove('show','open')};
var startTips=function(slug,force){var d=bySlug[slug];tipList=(d&&d.tips)||[];hideTips();tipI=0;
  if(!tipList.length||!B.tips||(B.preview&&!force))return;
  var web=d&&/website/i.test((d.tagline||'')+' '+(d.name||''))&&!/\bapp\b/i.test(d.tagline||''),lbl=web?'Website features':'App features';mini.childNodes.forEach(function(n){if(n.nodeType===3&&n.textContent.trim())n.textContent=lbl});$('tip').setAttribute('aria-label',lbl);
  tipT=setTimeout(function(){if(current!==slug)return;ft.classList.add('show');if(force||(B.tips&&!seen(slug)))openTips()},force?0:4500)};
var endTips=function(){foldTips();tipI=0};
mini.addEventListener('click',function(){if(ft.classList.contains('open'))foldTips();else openTips()});
$('tipnext').addEventListener('click',function(){if(tipI<tipList.length-1){tipI++;paintTip();auto()}else endTips()});
$('tipskip').addEventListener('click',foldTips);$('tipx').addEventListener('click',foldTips);
($('tipsbtn')||document.createElement('button')).addEventListener('click',function(){closeMenu();if(current)startTips(current,true);else{toast('Open an app first, then tap this again.',false)}});

var toastT;var toast=function(msg,bad){var t=$('toast');t.textContent=msg;t.style.borderColor=bad===false?'rgba(207,196,255,.5)':'';t.style.background=bad===false?'#1b1830':'';t.style.color=bad===false?'#eee':'';t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('on')},5000)};

route();

/* ---------- session clock (server is the source of truth) ---------- */
/* ---------- live updates: when an app is updated in SMR Admin (or by Claude), open pages update themselves ---------- */
var ver=null,verKey=function(j){return JSON.stringify(j.apps||{})};
var applyVersions=function(j){if(!j||!j.apps)return;
  if(!ver){ver={apps:j.apps,build:j.build};return}
  var old=ver;ver={apps:j.apps,build:j.build};
  if(j.build!==old.build||Object.keys(j.apps).join()!==Object.keys(old.apps).join()){location.reload();return}
  var changed=Object.keys(j.apps).filter(function(k){return j.apps[k]!==old.apps[k]});
  if(!changed.length)return;
  if(B.direct){location.reload();return}
  if(current&&changed.indexOf(current)>=0){var sl=current;fresh();frame.src='/demo/run/'+encodeURIComponent(sl)+'/?u='+Date.now();toast('This app has just been updated',false)}
  if(!current)location.reload()};
var pollVer=function(){fetch('/demo/api.php?a=state'+(B.preview?'&preview=1':''),{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.json()}).then(applyVersions).catch(function(){})};
pollVer();
if(B.preview){setInterval(pollVer,20000);document.addEventListener('visibilitychange',function(){if(!document.hidden)pollVer()});return}
var offset=B.now-Date.now()/1000,expires=B.expires,warned=false,timer=$('timer'),clock=$('clock');
var tick=function(){
  if(stopped)return;
  if(B.nolimit){timer.style.display='none';return}
  var left=Math.max(0,Math.round(expires-(Date.now()/1000+offset)));
  var m=Math.floor(left/60),s=left%60;
  if(left>=86400){var dd=Math.floor(left/86400),hh=Math.floor(left%86400/3600);clock.textContent=dd+'d '+hh+'h'}else
  clock.textContent=(m>=60?Math.floor(m/60)+':'+String(m%60).padStart(2,'0'):m)+':'+String(s).padStart(2,'0');
  timer.classList.toggle('low',left<=300&&left>60);
  timer.classList.toggle('crit',left<=60);
  if(left<=60&&left>0&&!warned){warned=true;toast('1 minute left. Your demo session is about to end.')}
  if(left>60)warned=false;
  if(left<=0){check(true)}
};
var checking=false;
var check=function(final){if(checking||stopped)return;checking=true;
  fetch('/demo/api.php?a=state',{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.json()}).then(function(j){
    checking=false;
    if(j.state!=='ok'){expiredOn(j.state);return}
    offset=j.now-Date.now()/1000;expires=j.expires_at;applyVersions(j);
  }).catch(function(){checking=false;if(final&&expires-(Date.now()/1000+offset)<=-5)expiredOn()})};
tick();setInterval(tick,1000);setInterval(check,20000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)check(false)});
})();
</script>
<script>/* app feel: no pinch or double-tap zoom */(function(){document.addEventListener('gesturestart',function(e){e.preventDefault()},{passive:false});document.addEventListener('gesturechange',function(e){e.preventDefault()},{passive:false});document.addEventListener('touchmove',function(e){if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false});})();</script>
</body>
</html>

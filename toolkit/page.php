<?php
/* SMR Link (public link page): shared as TK_LINK_BASE/@<handle>, e.g. smrgraphics.co.uk/@goldencrust (forwarded to this site) (root .htaccess → toolkit/page.php?h=). Free with the SMR Toolkit. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
require dirname(__DIR__) . '/demo-lib/toolkit.php';
require __DIR__ . '/icons.php';

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; script-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'");
header('Cache-Control: no-cache');

$h = strtolower((string) ($_GET['h'] ?? ''));
$r = null;
if (preg_match('/^[a-z0-9-]{3,30}$/', $h)) { $st = tk_db()->prepare('SELECT * FROM tk_biz WHERE handle = ?'); $st->execute([$h]); $r = $st->fetch() ?: null; }
$me = tk_session();
$mine = $r && $me && (int) $me['id'] === (int) $r['uid'];
/* Taken down by SMR or the owner's account suspended: a neutral page for everyone (the owner sees the reason in their toolkit). */
if ($r && !$mine && ((int) ($r['down'] ?? 0) || (int) $r['live']) && !tk_page_ok($r)) {
    http_response_code(410);
    header('X-Robots-Tag: noindex');
    echo '<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>This page isn\'t available</title>'
        . '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b0d;color:#f3f2ee;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px}a{color:#ec4899}</style>'
        . '<div><h1 style="font-weight:500">This page isn\'t available</h1><p>It may have been taken down or paused.</p><p><a href="/toolkit/?s=410">SMR Toolkit</a></p></div></html>';
    exit;
}
if (!$r || (!(int) $r['live'] && !$mine)) {
    http_response_code(404);
    header('X-Robots-Tag: noindex');
    echo '<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found</title>'
        . '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b0d;color:#f3f2ee;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px}a{color:#ec4899}</style>'
        . '<div><h1 style="font-weight:500">This page isn\'t here</h1><p>It may have moved or not be live yet.</p><p><a href="/toolkit/?s=404">Make your own free page with SMR Toolkit</a></p></div></html>';
    exit;
}
$d = json_decode($r['data'], true) ?: [];
$src = tk_src();
$bot = tk_is_bot();
if (!$mine && !$bot) {
    tk_db()->prepare('UPDATE tk_biz SET views = views + 1 WHERE uid = ?')->execute([(int) $r['uid']]);
    tk_count((int) $r['uid'], 'view', '', $src);
    tk_count((int) $r['uid'], 'hour', date('H'), '');
}
else header('X-Robots-Tag: noindex');
$btns = tk_page_buttons($d);
$acc = preg_match('/^#[0-9a-f]{6}$/i', (string) ($d['colour'] ?? '')) ? $d['colour'] : '';
$light = ($d['theme'] ?? 'dark') === 'light';
$logo = $r['logo'] ? '/toolkit/api.php?a=logo&u=' . (int) $r['uid'] . '&v=' . (int) $r['logo'] : '';
$name = (string) ($d['biz'] ?? $h);
$about = (string) ($d['about'] ?? '');
$url = TK_LINK_BASE . '/@' . $h;   // the public SMR Link address (one setting in demo-lib/toolkit.php)
$init = strtoupper(mb_substr(preg_replace('/^(the)\s+/i', '', $name), 0, 1));
?><!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title><?= h($name) ?></title>
<meta name="description" content="<?= h($about !== '' ? $about : $name . ': contact, menu, directions and more.') ?>">
<meta property="og:title" content="<?= h($name) ?>">
<meta property="og:description" content="<?= h($about !== '' ? $about : 'Tap to message, call, order or find us.') ?>">
<meta property="og:url" content="<?= h($url) ?>">
<?php if ($logo): ?><meta property="og:image" content="<?= h('https://' . ($_SERVER['HTTP_HOST'] ?? 'smrgraphics.co.uk') . $logo) ?>"><?php endif; ?>
<meta name="theme-color" content="<?= $light ? '#f6f4ef' : '#0b0b0d' ?>">
<style>
@font-face{font-family:Pop;font-weight:400;font-display:swap;src:url(/fonts/Poppins-Regular.woff2) format("woff2")}
@font-face{font-family:Man;font-weight:500;font-display:swap;src:url(/fonts/manrope-latin-500-normal.woff2) format("woff2")}
@font-face{font-family:Man;font-weight:700;font-display:swap;src:url(/fonts/manrope-latin-700-normal.woff2) format("woff2")}
:root{--bg:<?= $light ? '#f6f4ef' : '#0b0b0d' ?>;--card:<?= $light ? '#fff' : '#16161b' ?>;--ink:<?= $light ? '#15151a' : '#f3f2ee' ?>;--mut:<?= $light ? '#5e5e68' : '#a4a4ad' ?>;--line:<?= $light ? '#e3e0d8' : '#2a2a31' ?>;
--acc:<?= $acc ?: '#a855f7' ?>;--grad:<?= $acc ? $acc : 'linear-gradient(90deg,#8b5cf6,#ec4899)' ?>}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--ink)}
body{font:500 16px/1.5 Man,system-ui,sans-serif;-webkit-font-smoothing:antialiased;min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:max(34px,env(safe-area-inset-top)) 18px max(24px,env(safe-area-inset-bottom))}
.glow{position:fixed;inset:-30% -10% auto;height:70vh;background:radial-gradient(closest-side,color-mix(in srgb,var(--acc) 26%,transparent),transparent);pointer-events:none;z-index:0}
main{position:relative;z-index:1;width:100%;max-width:440px;display:flex;flex-direction:column;align-items:center;text-align:center}
.logo{width:112px;height:112px;border-radius:28px;background:var(--card);border:1px solid var(--line);display:grid;place-items:center;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,<?= $light ? '.08' : '.4' ?>)}
.logo img{width:100%;height:100%;object-fit:contain}
.logo b{font:400 46px/1 Pop,sans-serif;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;padding-bottom:.1em}
h1{font:400 clamp(26px,7vw,32px)/1.3 Pop,sans-serif;margin:18px 0 4px;letter-spacing:-.01em}
.about{color:var(--mut);margin:0 0 22px;max-width:34ch}
.btns{width:100%;display:flex;flex-direction:column;gap:11px}
.b{display:flex;align-items:center;gap:13px;padding:15px 18px;border-radius:16px;background:var(--card);border:1px solid var(--line);color:inherit;text-decoration:none;font-weight:700;transition:transform .15s,border-color .2s}
.b:active{transform:scale(.98)}.b:hover{border-color:var(--acc)}
.b svg{width:22px;height:22px;flex:none}.b span{flex:1;text-align:left}.b i{opacity:.45;font-style:normal}
.b.wa{background:#25d366;border-color:#25d366;color:#05230f}
.b.first:not(.wa){background:var(--grad);border:0;color:#fff}
.hours{margin-top:24px;width:100%;text-align:left;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 18px;white-space:pre-line;color:var(--mut);font-size:15px}
.hours strong{display:block;color:var(--ink);margin-bottom:4px}
.addr{margin-top:12px;color:var(--mut);font-size:14px}
.badge{margin-top:34px;display:inline-flex;align-items:center;gap:8px;font-size:12.5px;color:var(--mut);text-decoration:none;padding:7px 12px;border-radius:99px;border:1px solid var(--line)}
.badge img{height:15px;width:auto}
.report{margin-top:14px;font-size:11.5px;color:var(--mut);opacity:.75;text-decoration:underline;text-underline-offset:2px}
.prev{position:fixed;top:0;left:0;right:0;z-index:5;background:#ffd23f;color:#201600;font-size:13px;font-weight:700;text-align:center;padding:7px 10px}
.prev a{color:inherit}
</style>
</head>
<body>
<?php if ($mine && (int) ($r['down'] ?? 0)): ?><div class="prev">This page has been taken down by SMR, so only you can see it. <a href="/toolkit/#tool=page">See why</a></div><?php elseif ($mine && !(int) $r['live']): ?><div class="prev">Only you can see this. <a href="/toolkit/#tool=page">Make it live</a></div><?php endif; ?>
<div class="glow"></div>
<main>
  <div class="logo"><?php if ($logo): ?><img src="<?= h($logo) ?>" alt="<?= h($name) ?> logo"><?php else: ?><b><?= h($init) ?></b><?php endif; ?></div>
  <h1><?= h($name) ?></h1>
  <?php if ($about !== ''): ?><p class="about"><?= h($about) ?></p><?php else: ?><div style="height:18px"></div><?php endif; ?>
  <nav class="btns">
  <?php $xi = 0; foreach ($btns as $i => $b): $key = $b['k'] === 'link' ? 'x' . ($xi++) : $b['k']; $go = '/toolkit/go.php?h=' . rawurlencode($h) . '&k=' . $key . '&s=' . $src; ?>
    <a class="b <?= h($b['k']) ?><?= $i === 0 ? ' first' : '' ?>" href="<?= h($go) ?>"<?= preg_match('#^https?://#', $b['u']) ? ' target="_blank" rel="noopener"' : '' ?>><?= tk_icon($b['k']) ?><span><?= h($b['t']) ?></span><i>›</i></a>
  <?php endforeach; ?>
  </nav>
  <?php if (trim((string) ($d['hours'] ?? '')) !== ''): ?><div class="hours"><strong>Opening hours</strong><?= h($d['hours']) ?></div><?php endif; ?>
  <?php if (trim(($d['address'] ?? '') . ($d['postcode'] ?? '')) !== ''): ?><div class="addr"><?= h(trim(($d['address'] ?? '') . ', ' . ($d['postcode'] ?? ''), ', ')) ?></div><?php endif; ?>
  <a class="badge" href="/toolkit/?s=badge">Made with <img src="/assets/brand/smr-link<?= $light ? '-dark' : '' ?>.svg" alt="SMR Link"></a>
  <a class="report" href="/toolkit/report.php?h=<?= h(rawurlencode($h)) ?>" rel="nofollow">Report this page</a>
</main>
</body>
</html>

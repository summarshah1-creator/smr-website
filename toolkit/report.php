<?php
/* "Report this page" for SMR Link pages (linked at the bottom of every page). Goes to SMR Admin → Toolkit → Reports with a push. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
require dirname(__DIR__) . '/demo-lib/toolkit.php';

header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; script-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'");
header('Cache-Control: no-store');

const TK_REPORT_WHY = ['scam' => 'Scam or fake', 'impersonation' => 'Pretending to be someone else', 'offensive' => 'Offensive or hateful', 'illegal' => 'Illegal', 'other' => 'Something else'];
$h = strtolower((string) ($_GET['h'] ?? $_POST['h'] ?? ''));
$r = null;
if (preg_match('/^[a-z0-9-]{3,30}$/', $h)) { $st = tk_db()->prepare('SELECT * FROM tk_biz WHERE handle = ?'); $st->execute([$h]); $r = $st->fetch() ?: null; }
$name = $r ? (string) ((json_decode($r['data'], true) ?: [])['biz'] ?? $h) : '';
$iph = hash('sha256', client_ip() . 'tkrep');
$done = false; $err = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $why = (string) ($_POST['why'] ?? '');
    $note = mb_substr(trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', (string) ($_POST['note'] ?? ''))), 0, 1000);
    if (!same_origin()) $err = 'Please try again from the page itself.';
    elseif (!$r) $err = 'We couldn\'t find that page.';
    elseif (!isset(TK_REPORT_WHY[$why])) $err = 'Pick what\'s wrong with the page.';
    elseif (too_many('tk-rep:' . $iph, 5, 3600)) $err = 'Thanks, we\'ve already had a few reports from you. Try again later, or email ' . TK_CHAT_EMAIL . '.';
    else {
        note_fail('tk-rep:' . $iph);
        tk_db()->prepare("INSERT INTO tk_reports (uid, handle, reason, note, at, iph, status) VALUES (?,?,?,?,?,?, 'open')")->execute([(int) $r['uid'], $h, $why, $note, now(), substr($iph, 0, 16)]);
        if (!too_many('tk-reppush:' . $h, 1, 3600)) {
            note_fail('tk-reppush:' . $h);
            try { require_once dirname(__DIR__) . '/demo-lib/push.php'; push_all('SMR Link reported: @' . $h, TK_REPORT_WHY[$why] . ($note !== '' ? ' · ' . mb_substr($note, 0, 100) : ''), '/demo-admin/#toolkit', 'tkrep-' . $h); } catch (Throwable $e) {}
        }
        $done = true;
    }
}
?><!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Report a page · SMR Link</title>
<link rel="icon" href="/toolkit/favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="/toolkit/icon-32.png"><link rel="apple-touch-icon" href="/toolkit/icon-180.png">
<style>
@font-face{font-family:Pop;font-weight:400;font-display:swap;src:url(/fonts/Poppins-Regular.woff2) format("woff2")}
@font-face{font-family:Man;font-weight:500;font-display:swap;src:url(/fonts/manrope-latin-500-normal.woff2) format("woff2")}
@font-face{font-family:Man;font-weight:700;font-display:swap;src:url(/fonts/manrope-latin-700-normal.woff2) format("woff2")}
*{box-sizing:border-box}html,body{margin:0;background:#0b0b0d;color:#f3f2ee}
body{font:500 16px/1.5 Man,system-ui,sans-serif;min-height:100vh;display:flex;justify-content:center;padding:max(34px,env(safe-area-inset-top)) 18px 40px}
main{width:100%;max-width:440px;text-align:center}
h1{font:400 28px/1.3 Pop,sans-serif;margin:8px 0 6px}
p{color:#b4b4bd;margin:0 0 20px}
form{text-align:left;display:grid;gap:10px}
label.o{display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:14px;background:#16161b;border:1px solid #2a2a31;cursor:pointer;font-weight:700}
label.o input{width:20px;height:20px;accent-color:#a855f7;margin:0}
label.o:has(input:checked){border-color:#a855f7;background:#1c1726}
textarea{width:100%;min-height:96px;border-radius:14px;background:#0d0d10;border:1px solid #2e2e35;color:#f3f2ee;padding:13px 14px;font:500 16px Man,sans-serif;resize:vertical}
.l{font-size:14px;font-weight:700;color:#cfcfd6;margin-top:8px}
button{min-height:52px;border-radius:999px;border:0;background:#f3f2ee;color:#0b0b0d;font:700 16px Man,sans-serif;cursor:pointer;margin-top:8px}
.err{background:#2a1214;color:#ffb3b3;padding:12px 14px;border-radius:12px;font-weight:700;font-size:15px}
.fine{color:#7d7d87;font-size:13px;margin-top:18px;text-align:center}
a{color:#d7d7de}
.ok{width:64px;height:64px;border-radius:50%;margin:10px auto 6px;display:grid;place-items:center;background:#0f2416;color:#8ef0a7;font-size:30px}
</style>
</head>
<body>
<main>
<?php if ($done): ?>
  <div class="ok">✓</div>
  <h1>Thanks for telling us</h1>
  <p>We'll look at <?= h($name ?: '@' . $h) ?> and take the page down if it breaks our rules.</p>
  <p><a href="/@<?= h($h) ?>">Back to the page</a></p>
<?php elseif (!$r): ?>
  <h1>Page not found</h1>
  <p>We couldn't find that page. If something's wrong, email <?= h(TK_CHAT_EMAIL) ?>.</p>
<?php else: ?>
  <h1>Report this page</h1>
  <p><?= h($name) ?> · <?= h(preg_replace('#^https?://#', '', TK_LINK_BASE)) ?>/@<?= h($h) ?></p>
  <form method="post" action="/toolkit/report.php">
    <input type="hidden" name="h" value="<?= h($h) ?>">
    <?php if ($err): ?><div class="err" role="alert"><?= h($err) ?></div><?php endif; ?>
    <?php foreach (TK_REPORT_WHY as $k => $t): ?>
      <label class="o"><input type="radio" name="why" value="<?= h($k) ?>"<?= (($_POST['why'] ?? '') === $k) ? ' checked' : '' ?> required> <?= h($t) ?></label>
    <?php endforeach; ?>
    <span class="l">Anything else we should know? <span style="font-weight:500;color:#7d7d87">(optional)</span></span>
    <textarea name="note" maxlength="1000"><?= h($_POST['note'] ?? '') ?></textarea>
    <button type="submit">Send report</button>
  </form>
  <p class="fine">Reports go to SMR Digital, who run SMR Link. We don't tell the page owner who reported it.<br><a href="/@<?= h($h) ?>">Back to the page</a></p>
<?php endif; ?>
</main>
</body>
</html>

<?php
/* Link page button taps: counts the tap (daily total, nothing about the visitor) and sends them on.
   The target always comes from the business's own profile, so this can never be used to redirect anywhere else. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
require dirname(__DIR__) . '/demo-lib/toolkit.php';
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
$h = strtolower((string) ($_GET['h'] ?? '')); $k = (string) ($_GET['k'] ?? ''); $s = strtolower((string) ($_GET['s'] ?? ''));
$r = null;
if (preg_match('/^[a-z0-9-]{3,30}$/', $h)) { $st = tk_db()->prepare('SELECT * FROM tk_biz WHERE handle = ?'); $st->execute([$h]); $r = $st->fetch() ?: null; }
if (!$r) { header('Location: /toolkit/'); exit; }
$me = tk_session();
if (!tk_page_ok($r) && !($me && (int) $me['id'] === (int) $r['uid'])) { header('Location: /@' . $h); exit; }
$d = json_decode($r['data'], true) ?: [];
$url = '';
if (preg_match('/^x([0-5])$/', $k, $m)) { $l = ($d['links'] ?? [])[(int) $m[1]] ?? null; if ($l) $url = (string) $l['u']; }
else foreach (tk_page_buttons($d) as $b) if ($b['k'] === $k) { $url = $b['u']; break; }
if ($url === '') { header('Location: /@' . $h); exit; }
if ((int) $r['live'] && !($me && (int) $me['id'] === (int) $r['uid']) && !tk_is_bot()) tk_count((int) $r['uid'], 'tap', preg_match('/^x[0-5]$/', $k) ? $k : (in_array($k, TK_BUTTONS, true) ? $k : 'other'), in_array($s, TK_SRC, true) ? $s : 'site');
if (preg_match('#^https?://#i', $url)) { header('Location: ' . $url, true, 302); exit; }
/* tel: / mailto: open from a tiny page (some browsers won't follow a redirect to them) */
header('Content-Type: text/html; charset=utf-8');
$u = h($url);
echo '<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=' . $u . '"><title>Opening…</title>'
    . '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b0d;color:#f3f2ee;font:17px/1.5 system-ui,sans-serif;text-align:center}a{color:#fff;font-weight:700}</style>'
    . '<p>Opening… <br><a href="' . $u . '">Tap here if nothing happens</a><br><br><a href="/@' . h($h) . '" style="font-weight:400;color:#a4a4ad">Back</a></p></html>';

<?php
/* SMR AI Edge: Learning Lab (owner only). Serves app.html with the login state; the app asks for the SMR Admin PIN when logged out.
   Also installable on its own (manifest.webmanifest). See learn/README.md. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
$tok = admin_token();
$cfg = $tok ? ['live' => 1, 'csrf' => $tok['csrf']] : ['live' => 1, 'login' => true];
$html = (string) file_get_contents(__DIR__ . '/app.html');
$v = '?v=' . filemtime(__DIR__ . '/app.html');
foreach (['engine.js', 'comps.js', 'assets/icons.js'] as $f) $html = str_replace('src="' . $f . '"', 'src="' . $f . '?v=' . @filemtime(__DIR__ . '/' . $f) . '"', $html);
$i = strpos($html, '<script>');
echo substr($html, 0, $i + 8) . 'window.LL_CFG=' . json_encode($cfg) . ";\n" . substr($html, $i + 8);

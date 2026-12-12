<?php
/* SMR Create (owner only). Serves app.html with the login state; the app asks for the SMR Admin PIN when logged out. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
$tok = admin_token();
$cfg = $tok ? ['live' => 1, 'csrf' => $tok['csrf']] : ['live' => 1, 'login' => true];
$html = (string) file_get_contents(__DIR__ . '/app.html');
$i = strpos($html, '<script>');
echo substr($html, 0, $i + 8) . 'window.CR=' . json_encode($cfg) . ";\n" . substr($html, $i + 8);

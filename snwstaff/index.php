<?php
/* SnW Staff: shop tablet + staff phone. smrgraphics.co.uk/snw */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
header('X-Content-Type-Options: nosniff'); header('X-Robots-Tag: noindex, nofollow'); header('X-Frame-Options: SAMEORIGIN');
header('Cache-Control: no-store, must-revalidate'); header('Referrer-Policy: same-origin');
$v = function (string $f) { return '/snwstaff/' . $f . '?v=' . @filemtime(__DIR__ . '/' . $f); };
?><!doctype html><html lang="en-GB"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#170834">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="SnW Staff">
<link rel="manifest" href="/snwstaff/manifest.webmanifest"><link rel="apple-touch-icon" href="/snwstaff/img/apple-touch-icon.png"><link rel="icon" href="/snwstaff/img/icon-192.png">
<title>SnW Staff</title>
<link rel="preload" href="/snwstaff/fonts/bc-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="<?= $v('app.css') ?>">
</head><body><div id="app"><header class="top"></header><main id="views"></main><nav class="nav" style="display:none"></nav></div>
<script src="<?= $v('app.js') ?>"></script><script src="<?= $v('views.js') ?>"></script>
</body></html>

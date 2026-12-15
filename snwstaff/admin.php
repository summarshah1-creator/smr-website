<?php
/* SnW Staff: owner screens. Inside SMR Admin → Staff (SnW) (iframe) or on its own. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
header('X-Content-Type-Options: nosniff'); header('X-Robots-Tag: noindex, nofollow'); header('X-Frame-Options: SAMEORIGIN');
header('Cache-Control: no-store, must-revalidate');
if (!admin_token()) { header('Location: /demo-admin/'); exit; }
$v = function (string $f) { return '/snwstaff/' . $f . '?v=' . @filemtime(__DIR__ . '/' . $f); };
?><!doctype html><html lang="en-GB" class="adm"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#170834"><title>SnW Staff · Owner</title>
<link rel="icon" href="/snwstaff/img/icon-192.png"><link rel="stylesheet" href="<?= $v('app.css') ?>">
</head><body class="adm"><div id="app"><aside class="side"></aside><div class="main"><header class="top"></header><main id="views"></main><nav class="nav"></nav></div></div>
<script>window.SW_BOOT={admin:true,embed:<?= !empty($_GET['embed']) ? 'true' : 'false' ?>};</script>
<script src="<?= $v('app.js') ?>"></script><script src="<?= $v('views.js') ?>"></script><script src="<?= $v('admin.js') ?>"></script>
</body></html>

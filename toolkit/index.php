<?php
/* SMR Toolkit page: app.html with no-cache and ?v=<file time> on its own files so phones always get the latest. */
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
$h = (string) file_get_contents(__DIR__ . '/app.html');
$h = preg_replace_callback('/(src|href)="((?:tk|tools|quiz|qr|mock|chat|esign)\.(?:js|css))"/', function ($m) {
    return $m[1] . '="' . $m[2] . '?v=' . @filemtime(__DIR__ . '/' . $m[2]) . '"';
}, $h);
echo $h;

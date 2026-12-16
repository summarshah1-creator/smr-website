<?php
// Serves index.html with no caching and ?v=<file time> on every local script and stylesheet,
// so phones always get the newest version after a deploy.
header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('X-Robots-Tag: noindex, nofollow');
$h = file_get_contents(__DIR__ . '/index.html');
$h = preg_replace_callback('/(src|href)="((?:\.\.\/)?[A-Za-z0-9_\/.-]+\.(?:js|css|json))"/', function ($m) {
    $f = __DIR__ . '/' . $m[2]; return $m[1] . '="' . $m[2] . (is_file($f) ? '?v=' . filemtime($f) : '') . '"';
}, $h);
echo $h;

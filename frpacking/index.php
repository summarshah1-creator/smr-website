<?php
// FR Packaging Savings Checker (live copy of the Claude artifact "FR Savings Checker", cf3edd90-c13d-44ea-8d75-6379156d5de0).
// No caching of the page; scripts get ?v=<file time> so phones fetch new versions.
header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('X-Robots-Tag: noindex, nofollow');
$h = file_get_contents(__DIR__ . '/app.html');
$h = preg_replace_callback('/src="((?:pack\/)?[a-z0-9_-]+\.js)"/i', function ($m) {
    $f = __DIR__ . '/' . $m[1]; return 'src="' . $m[1] . (is_file($f) ? '?v=' . filemtime($f) : '') . '"';
}, $h);
echo $h;

<?php
/* Photos (selfies, receipts, invoices…) for the owner only. Files live in private storage. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
require dirname(__DIR__) . '/demo-lib/snwstaff.php';
header('X-Content-Type-Options: nosniff'); header('X-Robots-Tag: noindex, nofollow');
if (!admin_token()) { http_response_code(403); exit; }
$p = sw_photo_path((string) ($_GET['f'] ?? ''));
if (!$p) { http_response_code(404); exit; }
$ext = strtolower(pathinfo($p, PATHINFO_EXTENSION));
header('Content-Type: ' . ($ext === 'png' ? 'image/png' : ($ext === 'webp' ? 'image/webp' : 'image/jpeg')));
header('Cache-Control: private, max-age=86400');
header('Content-Length: ' . filesize($p));
readfile($p);

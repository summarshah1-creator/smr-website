<?php
/* TutorBook API router: api/index.php?a=<action>. ping is GET; everything else is POST JSON with the X-CSRF header. */
declare(strict_types=1);
define('TB_API', true);
require __DIR__ . '/bootstrap.php';
require __DIR__ . '/actions.php';

header('X-Frame-Options: SAMEORIGIN');
$a = preg_replace('/[^A-Za-z]/', '', (string)($_GET['a'] ?? ''));
try {
    session_boot();
    if ($a === 'ping') json_out($A['ping']([]));
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Use POST.', 405);
    if (!isset($A[$a])) fail('Unknown action.', 404);
    csrf_check();
    rate_limit('api', 300, 60, 'You are going a bit fast. Wait a few seconds.');
    $raw = file_get_contents('php://input') ?: '{}';
    if (strlen($raw) > 12 * 1024 * 1024) fail('That upload is too large.', 413);
    $data = json_decode($raw, true); if (!is_array($data)) $data = [];
    $res = $A[$a]($data);
    session_write_close();
    json_out(is_array($res) ? $res : ['ok' => true]);
} catch (ApiError $e) {
    $code = $e->getCode(); json_out(['error' => $e->getMessage()], $code >= 400 && $code < 600 ? $code : 400);
} catch (Throwable $e) {
    if (db()->inTransaction()) db()->rollBack();
    error_log('[' . $a . '] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    json_out(['error' => 'Something went wrong on our side. Please try again.'], 500);
}

<?php
/* Hourly jobs: scheduled social posts that Ayrshare could not hold, reminders, new reviews and tidying old data.
   Run from the server's scheduler, e.g.  php /path/to/api/cron.php  or  curl "https://site/api/cron.php?key=TB_CRON_KEY" */
declare(strict_types=1);
define('TB_API', true);
require __DIR__ . '/bootstrap.php';
require __DIR__ . '/actions.php';
if (PHP_SAPI !== 'cli' && (TB_CRON_KEY === '' || !hash_equals(TB_CRON_KEY, (string)($_GET['key'] ?? '')))) { http_response_code(403); exit; }

$log = [];
$s = settings(); $on = $s['reminders'] ?? [];
$done = kv_get('cronDone', []); $mark = function (string $k) use (&$done) { if (isset($done[$k])) return false; $done[$k] = time(); return true; };

foreach (where('social', fn($p) => ($p['status'] ?? '') === 'scheduled' && empty($p['remote']) && strtotime($p['at']) <= time()) as $p) {
    try { $r = ayrshare_post(array_merge($p, ['status' => 'now'])); $p['status'] = 'posted'; $p['postedAt'] = iso(); $p['remote'] = $r['id'] ?? null; put('social', $p); $log[] = 'posted ' . $p['id']; } catch (Throwable $e) { $log[] = 'post failed ' . $p['id']; }
}
$tom = date('Y-m-d', strtotime('+1 day'));
if ((int)date('G') === 17 && ($on['lessonTomorrow'] ?? true)) foreach (where('lessons', fn($l) => substr($l['start'], 0, 10) === $tom && ($l['status'] ?? '') !== 'cancelled') as $l) {
    foreach ($l['studentIds'] as $sid) { $st = get('students', $sid); if (!$st || !$mark("lt|{$l['id']}|$sid")) continue; $when = date('H:i', strtotime($l['start'])); notify_family($st['familyId'], "Tomorrow at $when: lesson" . (($l['mode'] ?? '') === 'online' ? ' (online)' : ''), '#/portal/lessons'); $f = get('families', $st['familyId']); if (!empty($f['email'])) send_mail($f['email'], 'Lesson tomorrow at ' . $when, "Hello,\n\nA reminder that {$st['name']} has a lesson tomorrow at $when." . (($l['mode'] ?? '') === 'online' ? "\nJoin from the portal: " . TB_APP_URL . "/#/class/{$l['id']}" : '') . "\n\nTutorBook"); }
}
if ((int)date('G') === 9 && ($on['invoiceOverdue'] ?? true)) foreach (rows('invoices') as $i) {
    if (($i['status'] ?? '') === 'due' && strtotime($i['due']) < strtotime('today')) { $i['status'] = 'overdue'; put('invoices', $i); }
    if (($i['status'] ?? '') === 'overdue' && $mark('io|' . $i['id'] . '|' . date('W'))) notify_family($i['familyId'], 'Invoice ' . $i['number'] . ' for ' . money_fmt((int)$i['total']) . ' is overdue', '#/portal/billing');
}
if ((int)date('G') === 8 && ($on['docsExpiring'] ?? true)) foreach (where('docs', fn($d) => !empty($d['expiry']) && strtotime($d['expiry']) - time() < 60 * 86400 && strtotime($d['expiry']) > time()) as $d) if ($mark('de|' . $d['id'])) notify_role('admin', $d['name'] . ' expires ' . date('j M Y', strtotime($d['expiry'])), '#/staff/people');
if ((int)date('G') % 6 === 0) { try { $n = sync_reviews(); if ($n) $log[] = "$n reviews"; } catch (Throwable $e) {} }

$ret = $s['retention'] ?? [];
if (!empty($ret['enquiries'])) foreach (where('enquiries', fn($e) => in_array($e['status'] ?? '', ['lost', 'done'], true) && strtotime($e['at']) < strtotime('-' . (int)$ret['enquiries'] . ' months')) as $e) del('enquiries', $e['id']);
foreach ($done as $k => $t) if ($t < time() - 40 * 86400) unset($done[$k]);
kv_set('cronDone', $done);
$s['reminderLog'] = array_slice(array_merge($s['reminderLog'] ?? [], [['at' => iso(), 'text' => 'Hourly run: ' . (implode(', ', $log) ?: 'nothing due')]]), -50); put('settings', $s);
echo "ok\n";

<?php
/* SnW Staff API. Tablet (registered device + staff PIN ticket), staff phone (read-only), owner (SMR Admin cookie). */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
require dirname(__DIR__) . '/demo-lib/snwstaff.php';
header('X-Content-Type-Options: nosniff'); header('X-Robots-Tag: noindex, nofollow'); header('Cache-Control: no-store');

$a = (string) ($_GET['a'] ?? '');
$in = json_decode((string) file_get_contents('php://input'), true) ?: [];
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !same_origin()) json_out(['error' => 'Bad origin'], 403);

$p = sw_db();
$admin = (bool) admin_token();
$dev = sw_device();
$tix = sw_ticket($dev);
$ip = client_ip();
try { sw_tick(); } catch (Throwable $e) {}

$who = $admin && !$tix ? 'Owner' : ($tix['name'] ?? '');
function need(bool $ok, string $msg = 'Not allowed', int $code = 403): void { if (!$ok) json_out(['error' => $msg], $code); }
function staff_pub(array $s): array { return ['id' => (int) $s['id'], 'name' => $s['name'], 'role' => $s['role']]; }
function num($v) { return ($v === '' || $v === null) ? null : (float) $v; }
function sw_lines($ls): array { $o = []; foreach ((array) $ls as $l) { $id = (int) ($l['id'] ?? 0); $q = (float) ($l['qty'] ?? 0); if ($id > 0 && $q != 0) $o[] = ['id' => $id, 'qty' => $q, 'name' => mb_substr((string) ($l['name'] ?? ''), 0, 80)]; } return $o; }
function sw_stock_add(array $lines, int $sign, string $who): void { $u = sw_db()->prepare('UPDATE sw_items SET qty = COALESCE(qty, 0) + ?, updated_at = ? WHERE id = ?'); foreach ($lines as $l) $u->execute([$sign * $l['qty'], time(), $l['id']]); }
$canWork = $admin || ($tix && !(int) $tix['readonly']);   // can log stock, temps, cleaning

/* ---------------- open ---------------- */
if ($a === 'boot') {
    $me = $tix && (int) $tix['readonly'] ? ['id' => (int) $tix['staff_id'], 'name' => $tix['name']] : null;
    json_out(['now' => time(), 'admin' => $admin, 'device' => $dev ? ['id' => (int) $dev['id'], 'name' => $dev['name']] : null, 'me' => $me,
        'cats' => SW_CATS, 'settings' => array_intersect_key(sw_settings(), array_flip(['open', 'close', 'points', 'shop', 'deliveries'])), 'day' => sw_day(time())]);
}

if ($a === 'pair') {
    need($post);
    $code = preg_replace('/\D/', '', (string) ($in['code'] ?? ''));
    if (sw_too_many('pair:' . $ip, 8, 900)) json_out(['error' => 'Too many tries. Wait 15 minutes.'], 429);
    $s = $p->prepare('SELECT * FROM sw_pair WHERE code = ? AND expires > ?'); $s->execute([$code, time()]);
    $r = $s->fetch();
    if (!$r) { sw_fail('pair:' . $ip); json_out(['error' => 'That code is wrong or has run out. Make a new one in SMR Admin.'], 400); }
    $tok = rand_token(32);
    $p->prepare('INSERT INTO sw_devices (name, token_hash, created_at, last_seen) VALUES (?,?,?,?)')->execute([$r['name'] ?: 'Shop tablet', hash('sha256', $tok), time(), time()]);
    $p->prepare('DELETE FROM sw_pair WHERE code = ?')->execute([$code]);
    set_cookie(SW_DEV_COOKIE, $tok, time() + 5 * 365 * 86400, '/', 'Strict');
    sw_audit('Owner', 'tablet registered', $r['name'] ?: 'Shop tablet', '', '', '');
    json_out(['ok' => true, 'token' => $tok, 'name' => $r['name'] ?: 'Shop tablet']);
}

/* Staff PIN on the tablet → short ticket. */
if ($a === 'pin') {
    need($post);
    need((bool) $dev, 'This device isn\'t the shop tablet.');
    $k = 'pin:' . $dev['id'];
    if (sw_too_many($k, 6, 300) || sw_too_many('pinip:' . $ip, 12, 900)) json_out(['error' => 'Too many wrong PINs. Wait 5 minutes.'], 429);
    $s = sw_staff_by_pin((string) ($in['pin'] ?? ''));
    if (!$s) { sw_fail($k); sw_fail('pinip:' . $ip); json_out(['error' => 'Wrong PIN'], 400); }
    json_out(['ticket' => sw_new_ticket((int) $s['id'], (int) $dev['id'], false), 'staff' => staff_pub($s), 'state' => sw_state((int) $s['id'])]);
}

/* Staff phone: name + PIN → read-only (hours + guide). */
if ($a === 'phone_login') {
    need($post);
    if (sw_too_many('ph:' . $ip, 6, 900)) json_out(['error' => 'Too many tries. Wait 15 minutes.'], 429);
    $s = sw_staff_by_pin((string) ($in['pin'] ?? ''), (string) ($in['name'] ?? ''));
    if (!$s) { sw_fail('ph:' . $ip); json_out(['error' => 'Name or PIN is wrong'], 400); }
    $t = sw_new_ticket((int) $s['id'], 0, true);
    set_cookie(SW_ME_COOKIE, $t, time() + 30 * 86400, '/', 'Strict');
    json_out(['ok' => true, 'me' => ['id' => (int) $s['id'], 'name' => $s['name']]]);
}
if ($a === 'phone_logout') { set_cookie(SW_ME_COOKIE, '', time() - 3600, '/', 'Strict'); json_out(['ok' => true]); }
if ($a === 'logout') { if ($tix && !(int) $tix['readonly']) $p->prepare('DELETE FROM sw_tix WHERE id = ?')->execute([$tix['id']]); json_out(['ok' => true]); }

/* ---------------- clock in / out / breaks (tablet only) ---------------- */
if ($a === 'clock') {
    need($post);
    need((bool) $dev, 'This device isn\'t the shop tablet.');
    need($tix && !(int) $tix['readonly'], 'Enter your PIN again.', 401);
    $sid = (int) $tix['staff_id']; $act = (string) ($in['act'] ?? ''); $now = time();
    $photo = sw_save_photo((string) ($in['photo'] ?? ''), 'sel');
    if ($photo === '') json_out(['error' => 'We need a clear photo of you. Allow the camera and try again.'], 400);
    $st = sw_state($sid); $set = sw_settings(); $msg = '';
    if ($act === 'in') {
        if ($st['in']) json_out(['error' => 'You are already clocked in.', 'state' => $st], 409);
        $flags = '';
        $q = $p->prepare('SELECT MAX(out_at) FROM sw_shifts WHERE staff_id = ? AND voided = 0'); $q->execute([$sid]);
        $lastOut = (int) $q->fetchColumn();
        if ($lastOut && $now - $lastOut < 600) $flags = sw_add_flag($flags, 're-clock');
        $srow = $p->query('SELECT * FROM sw_staff WHERE id = ' . $sid)->fetch();
        $u = json_decode($srow['usual'] ?: '{}', true) ?: [];
        $day = sw_day($now); $usual = $u[(string) date('N', strtotime($day . ' 12:00'))] ?? '';
        $late = 0;
        if (preg_match('/^\d\d:\d\d$/', $usual)) { $t = strtotime($day . ' ' . $usual); if ($usual < '06:00') $t += 86400; $late = (int) floor(($now - $t) / 60); if ($late > (int) $set['grace']) $flags = sw_add_flag($flags, 'late'); }
        $p->prepare('INSERT INTO sw_shifts (staff_id, in_at, in_photo, in_dev, flags) VALUES (?,?,?,?,?)')->execute([$sid, $now, $photo, $dev['id'], $flags]);
        if (!$srow['ref_photo']) $p->prepare('UPDATE sw_staff SET ref_photo = ? WHERE id = ?')->execute([$photo, $sid]);
        if ($late > (int) $set['grace'] && $late < 300) sw_push('SnW: ' . $tix['name'] . ' clocked in late', $late . ' min late (usually ' . $usual . ').', 'late-' . $sid . '-' . $day, 0);
        $msg = 'in';
    } elseif ($act === 'out') {
        need($st['in'], 'You are not clocked in.');
        $sh = sw_open_shift($sid);
        $p->prepare('UPDATE sw_breaks SET end_at = ? WHERE shift_id = ? AND end_at IS NULL')->execute([$now, $sh['id']]);
        $flags = $sh['flags'];
        if ($now - (int) $sh['in_at'] < 1800) $flags = sw_add_flag($flags, 'short');
        $p->prepare('UPDATE sw_shifts SET out_at = ?, out_photo = ?, out_dev = ?, flags = ? WHERE id = ?')->execute([$now, $photo, $dev['id'], $flags, $sh['id']]);
        $msg = 'out';
    } elseif ($act === 'bstart') {
        need($st['in'] && !$st['break'], 'You can\'t start a break now.');
        $p->prepare('INSERT INTO sw_breaks (shift_id, start_at, start_photo) VALUES (?,?,?)')->execute([$st['shift'], $now, $photo]);
        $msg = 'bstart';
    } elseif ($act === 'bend') {
        need($st['in'] && $st['break'], 'You are not on a break.');
        $p->prepare('UPDATE sw_breaks SET end_at = ?, end_photo = ? WHERE shift_id = ? AND end_at IS NULL')->execute([$now, $photo, $st['shift']]);
        $msg = 'bend';
    } else json_out(['error' => 'Unknown'], 400);
    $res = ['ok' => true, 'act' => $msg, 'at' => $now, 'state' => sw_state($sid)];
    if ($msg === 'out') { $sh = sw_shifts($sid, sw_day($now - 86400), sw_day($now)); $last = end($sh); $res['mins'] = $last ? $last['mins'] : 0; }
    $p->prepare('DELETE FROM sw_tix WHERE id = ?')->execute([$tix['id']]);
    json_out($res);
}

if ($a === 'whosin') {
    need($admin || (bool) $dev);
    $rows = $p->query('SELECT sh.staff_id, sh.in_at, s.name, (SELECT start_at FROM sw_breaks b WHERE b.shift_id = sh.id AND b.end_at IS NULL) AS brk FROM sw_shifts sh JOIN sw_staff s ON s.id = sh.staff_id WHERE sh.out_at IS NULL AND sh.voided = 0 ORDER BY sh.in_at')->fetchAll();
    json_out(['in' => array_map(fn($r) => ['id' => (int) $r['staff_id'], 'name' => $r['name'], 'since' => (int) $r['in_at'], 'break' => (int) $r['brk']], $rows), 'now' => time()]);
}

/* Own hours: tablet ticket or phone login. */
if ($a === 'myhours') {
    need((bool) $tix, 'Log in first.', 401);
    $sid = (int) $tix['staff_id']; $wk = sw_week_start(sw_day(time()));
    $from = date('Y-m-d', strtotime($wk . ' 12:00') - 7 * 7 * 86400);
    $rows = sw_shifts($sid, $from, sw_day(time()));
    $out = array_map(fn($r) => ['day' => $r['day'], 'in' => (int) $r['in_at'], 'out' => $r['out_at'] !== null ? (int) $r['out_at'] : null, 'mins' => $r['mins'], 'bmins' => $r['bmins'], 'flags' => $r['flags']], $rows);
    json_out(['name' => $tix['name'], 'week' => $wk, 'shifts' => $out, 'state' => sw_state($sid), 'now' => time()]);
}

/* ---------------- stock ---------------- */
if ($a === 'items') {
    need($admin || (bool) $dev || ($tix && (int) $tix['readonly']));
    $items = $p->query('SELECT * FROM sw_items WHERE active = 1 ORDER BY cat, name')->fetchAll();
    $b = [];
    foreach ($p->query('SELECT * FROM sw_batches WHERE done = 0 ORDER BY expiry') as $r) $b[(int) $r['item_id']][] = $r;
    foreach ($items as &$i) { $i['batches'] = $b[(int) $i['id']] ?? []; if (!$admin) { unset($i['serial']); } }
    $open = $p->query('SELECT r.*, i.name AS item FROM sw_reports r LEFT JOIN sw_items i ON i.id = r.item_id WHERE r.resolved_at IS NULL ORDER BY r.at DESC LIMIT 50')->fetchAll();
    json_out(['items' => $items, 'reports' => $open, 'today' => date('Y-m-d')]);
}

if ($a === 'item_save') {
    need($post && $canWork);
    $id = (int) ($in['id'] ?? 0);
    $f = ['name' => trim((string) ($in['name'] ?? '')), 'cat' => (string) ($in['cat'] ?? 'dry')];
    need($f['name'] !== '' && isset(SW_CATS[$f['cat']]), 'Give it a name and a category.');
    $cols = ['aliases', 'supplier', 'brand', 'pack', 'unit', 'location', 'halal', 'notes', 'cond', 'issue', 'model', 'serial', 'warranty'];
    foreach ($cols as $c) $f[$c] = mb_substr(trim((string) ($in[$c] ?? '')), 0, 600);
    if ($admin && isset($in['daily'])) $f['daily'] = !empty($in['daily']) ? 1 : 0;
    if ($admin && array_key_exists('cost', $in)) $f['cost'] = num($in['cost']);
    foreach (['size', 'par', 'min_level', 'qty'] as $c) $f[$c] = num($in[$c] ?? null);
    $f['per_pack'] = ($in['per_pack'] ?? '') === '' ? null : (int) $in['per_pack'];
    $f['multipack'] = !empty($in['multipack']) ? 1 : 0;
    $f['equip'] = in_array($f['cat'], ['equip', 'small'], true) ? 1 : 0;
    if (!empty($in['issue_photo_new'])) $f['issue_photo'] = sw_save_photo((string) $in['issue_photo_new'], 'fault');
    $f['updated_at'] = time();
    if ($id) {
        $old = $p->query('SELECT * FROM sw_items WHERE id = ' . $id)->fetch();
        need((bool) $old, 'Not found', 404);
        if (!$admin) unset($f['serial']);
        $set = implode(', ', array_map(fn($k) => "$k = ?", array_keys($f)));
        $p->prepare("UPDATE sw_items SET $set WHERE id = ?")->execute([...array_values($f), $id]);
        if ($old['qty'] != $f['qty']) { $p->prepare('UPDATE sw_items SET counted_at = ?, counted_by = ? WHERE id = ?')->execute([time(), $who, $id]); }
        if (($f['cond'] ?? '') === 'broken' && $old['cond'] !== 'broken') {
            $p->prepare('INSERT INTO sw_reports (at, by_name, kind, item_id, text, photo) VALUES (?,?,?,?,?,?)')->execute([time(), $who, 'fault', $id, $f['issue'], $f['issue_photo'] ?? '']);
            sw_push('SnW: ' . $f['name'] . ' is broken', ($f['issue'] ?: 'Marked broken') . ' · ' . $who, 'fault-' . $id, 300);
        }
    } else {
        $p->prepare('INSERT INTO sw_items (' . implode(',', array_keys($f)) . ') VALUES (' . implode(',', array_fill(0, count($f), '?')) . ')')->execute(array_values($f));
        $id = (int) $p->lastInsertId();
    }
    json_out(['ok' => true, 'item' => $p->query('SELECT * FROM sw_items WHERE id = ' . $id)->fetch()]);
}

if ($a === 'item_del') {
    need($post && $admin);
    $p->prepare('UPDATE sw_items SET active = 0 WHERE id = ?')->execute([(int) ($in['id'] ?? 0)]);
    json_out(['ok' => true]);
}

if ($a === 'qty') {   // quick +/- on one item
    need($post && $canWork);
    $id = (int) ($in['id'] ?? 0);
    $p->prepare('UPDATE sw_items SET qty = ?, counted_at = ?, counted_by = ? WHERE id = ?')->execute([num($in['qty'] ?? null), time(), $who, $id]);
    json_out(['ok' => true]);
}

if ($a === 'count_save') {
    need($post && $canWork);
    $lines = is_array($in['lines'] ?? null) ? $in['lines'] : [];
    need(count($lines) > 0, 'Nothing counted yet.');
    $p->beginTransaction();
    $p->prepare('INSERT INTO sw_counts (at, by_name, lines, note) VALUES (?,?,?,?)')->execute([time(), $who, count($lines), mb_substr((string) ($in['note'] ?? ''), 0, 300)]);
    $cid = (int) $p->lastInsertId();
    $l = $p->prepare('INSERT INTO sw_count_lines (count_id, item_id, qty) VALUES (?,?,?)');
    $u = $p->prepare('UPDATE sw_items SET qty = ?, counted_at = ?, counted_by = ? WHERE id = ?');
    foreach ($lines as $iid => $q) { if ($q === '' || $q === null) continue; $l->execute([$cid, (int) $iid, (float) $q]); $u->execute([(float) $q, time(), $who, (int) $iid]); }
    $p->commit();
    json_out(['ok' => true, 'id' => $cid]);
}

if ($a === 'report') {   // running low / out / fault / other
    need($post && $canWork);
    $kind = in_array($in['kind'] ?? '', ['low', 'out', 'fault', 'other'], true) ? $in['kind'] : 'other';
    $iid = (int) ($in['item_id'] ?? 0);
    $text = mb_substr(trim((string) ($in['text'] ?? '')), 0, 500);
    $photo = !empty($in['photo']) ? sw_save_photo((string) $in['photo'], 'rep') : '';
    $p->prepare('INSERT INTO sw_reports (at, by_name, kind, item_id, text, photo) VALUES (?,?,?,?,?,?)')->execute([time(), $who, $kind, $iid ?: null, $text, $photo]);
    $name = $iid ? (string) $p->query('SELECT name FROM sw_items WHERE id = ' . $iid)->fetchColumn() : '';
    if ($kind === 'fault' && $iid) $p->prepare("UPDATE sw_items SET cond = CASE WHEN cond = 'broken' THEN 'broken' ELSE 'attention' END, issue = ? WHERE id = ?")->execute([$text, $iid]);
    $label = ['low' => 'Running low', 'out' => 'OUT OF STOCK', 'fault' => 'Problem', 'other' => 'Note'][$kind];
    sw_push('SnW: ' . $label . ($name ? ': ' . $name : ''), ($text !== '' ? $text . ' · ' : '') . $who, 'rep-' . $kind . '-' . $iid, 120);
    json_out(['ok' => true]);
}

if ($a === 'batch_add') {
    need($post && $canWork);
    $exp = (string) ($in['expiry'] ?? '');
    need((bool) preg_match('/^\d{4}-\d\d-\d\d$/', $exp), 'Pick the date.');
    $p->prepare('INSERT INTO sw_batches (item_id, expiry, qty, note, by_name, at) VALUES (?,?,?,?,?,?)')->execute([(int) $in['item_id'], $exp, mb_substr((string) ($in['qty'] ?? ''), 0, 40), mb_substr((string) ($in['note'] ?? ''), 0, 200), $who, time()]);
    json_out(['ok' => true]);
}
if ($a === 'batch_done') {
    need($post && $canWork);
    $p->prepare('UPDATE sw_batches SET done = 1 WHERE id = ?')->execute([(int) ($in['id'] ?? 0)]);
    json_out(['ok' => true]);
}

if ($a === 'waste') {
    need($post && $canWork);
    $iid = (int) ($in['item_id'] ?? 0); $q = (float) ($in['qty'] ?? 0); need($iid > 0 && $q > 0, 'Pick the item and how many.');
    $photo = !empty($in['photo']) ? sw_save_photo((string) $in['photo'], 'waste') : '';
    $cost = $p->query('SELECT cost FROM sw_items WHERE id = ' . $iid)->fetchColumn();
    $p->prepare('INSERT INTO sw_waste (at, by_name, item_id, qty, reason, note, photo, cost) VALUES (?,?,?,?,?,?,?,?)')->execute([time(), $who, $iid, $q, mb_substr((string) ($in['reason'] ?? ''), 0, 40), mb_substr((string) ($in['note'] ?? ''), 0, 300), $photo, $cost !== null && $cost !== false ? round((float) $cost * $q, 2) : null]);
    sw_stock_add([['id' => $iid, 'qty' => $q]], -1, $who);
    json_out(['ok' => true]);
}

/* ---------------- cleaning ---------------- */
if ($a === 'tasks') {
    need($admin || (bool) $dev);
    $now = time();
    $tasks = $p->query('SELECT * FROM sw_tasks WHERE active = 1 ORDER BY sort, id')->fetchAll();
    $keys = [];
    foreach ($tasks as &$t) { $pf = in_array($t['freq'], ['weekly', 'monthly'], true) ? $t['freq'] : 'daily'; $t['pkey'] = sw_pkey($pf, $now); $keys[$t['pkey']] = 1; }
    $done = [];
    $in_ = implode(',', array_map(fn($k) => $p->quote($k), array_keys($keys)));
    if ($in_) foreach ($p->query("SELECT * FROM sw_done WHERE pkey IN ($in_)") as $d) $done[$d['task_id'] . '|' . $d['pkey']] = $d;
    foreach ($tasks as &$t) { $d = $done[$t['id'] . '|' . $t['pkey']] ?? null; $t['done'] = $d ? ['by' => $d['by_name'], 'at' => (int) $d['at']] : null; }
    json_out(['tasks' => $tasks, 'day' => sw_day($now), 'now' => $now]);
}
if ($a === 'task_done') {
    need($post && $canWork);
    $tid = (int) ($in['id'] ?? 0);
    $t = $p->query('SELECT * FROM sw_tasks WHERE id = ' . $tid)->fetch();
    need((bool) $t, 'Not found', 404);
    $pf = in_array($t['freq'], ['weekly', 'monthly'], true) ? $t['freq'] : 'daily';
    $key = sw_pkey($pf, time());
    if (!empty($in['undo'])) { $p->prepare('DELETE FROM sw_done WHERE task_id = ? AND pkey = ?')->execute([$tid, $key]); json_out(['ok' => true]); }
    $photo = !empty($in['photo']) ? sw_save_photo((string) $in['photo'], 'clean') : '';
    if ((int) $t['photo'] && $photo === '' && !$admin) json_out(['error' => 'Take a photo of it clean first.'], 400);
    $p->prepare('DELETE FROM sw_done WHERE task_id = ? AND pkey = ?')->execute([$tid, $key]);
    $p->prepare('INSERT INTO sw_done (task_id, pkey, by_name, at, photo, note) VALUES (?,?,?,?,?,?)')->execute([$tid, $key, $who, time(), $photo, mb_substr((string) ($in['note'] ?? ''), 0, 300)]);
    json_out(['ok' => true]);
}

/* ---------------- temperatures ---------------- */
if ($a === 'temps') {
    need($admin || (bool) $dev);
    $since = strtotime(sw_day(time()) . ' 06:00');
    json_out(['today' => $p->query("SELECT * FROM sw_temps WHERE at >= $since ORDER BY at DESC")->fetchAll(), 'points' => sw_settings()['points']]);
}
if ($a === 'temp_add') {
    need($post && $canWork);
    $kind = (string) ($in['kind'] ?? '');
    need(in_array($kind, ['fridge', 'freezer', 'hot', 'cook', 'delivery'], true), 'Pick what you checked.');
    need(is_numeric($in['value'] ?? null), 'Type the temperature.');
    $v = round((float) $in['value'], 1);
    need($v > -40 && $v < 150, 'That temperature looks wrong. Check the probe.');
    $ok = sw_temp_ok($kind, $v, (string) ($in['sub'] ?? ''));
    $action = mb_substr(trim((string) ($in['action'] ?? '')), 0, 400);
    if (!$ok && mb_strlen($action) < 3) json_out(['error' => 'Too warm or too cold. Say what you did about it.', 'need_action' => true], 400);
    $point = mb_substr(trim((string) ($in['point'] ?? '')), 0, 80);
    $p->prepare('INSERT INTO sw_temps (at, by_name, point, kind, value, ok, action, item) VALUES (?,?,?,?,?,?,?,?)')->execute([time(), $who, $point, $kind, $v, $ok ? 1 : 0, $action, mb_substr((string) ($in['item'] ?? ''), 0, 120)]);
    if (!$ok) sw_push('SnW: temperature problem', $point . ' ' . $v . '°C · ' . $action . ' · ' . $who, 'temp-' . md5($point), 300);
    json_out(['ok' => true, 'good' => $ok]);
}

/* ---------------- notes (shift handover + messages from the owner) ---------------- */
if ($a === 'notes') {
    need($admin || (bool) $dev);
    $rows = $p->query('SELECT * FROM sw_notes WHERE at > ' . (time() - 3 * 86400) . ' OR kind = \'pinned\' ORDER BY kind = \'pinned\' DESC, at DESC LIMIT 30')->fetchAll();
    json_out(['notes' => $rows]);
}
if ($a === 'note_add') {
    need($post && $canWork);
    $t = mb_substr(trim((string) ($in['text'] ?? '')), 0, 500);
    need($t !== '', 'Write something first.');
    $kind = $admin && !empty($in['pinned']) ? 'pinned' : 'handover';
    $p->prepare('INSERT INTO sw_notes (at, by_name, text, kind) VALUES (?,?,?,?)')->execute([time(), $who, $t, $kind]);
    json_out(['ok' => true]);
}


/* ---------------- Now screen ---------------- */
if ($a === 'now') {
    need($admin || (bool) $dev || ($tix && (int) $tix['readonly']));
    $now = time(); $set = sw_settings(); $day = sw_day($now);
    $due = sw_due_list($now);
    $sn = []; foreach ($p->query('SELECT k, snooze_until, snooze_by FROM sw_due WHERE snooze_until > ' . $now)->fetchAll() as $r) $sn[$r['k']] = [(int) $r['snooze_until'], $r['snooze_by']];
    foreach ($due as &$d) { $d['snooze'] = $sn[$d['k']] ?? null; $d['over'] = !$d['done'] && $now >= $d['due']; }
    $whos = $p->query('SELECT sh.staff_id AS id, s.name, sh.in_at AS since, (SELECT start_at FROM sw_breaks b WHERE b.shift_id = sh.id AND b.end_at IS NULL) AS brk FROM sw_shifts sh JOIN sw_staff s ON s.id = sh.staff_id WHERE sh.out_at IS NULL AND sh.voided = 0 ORDER BY sh.in_at')->fetchAll();
    $notes = $p->query("SELECT * FROM sw_notes WHERE (kind = 'pinned') OR at > " . ($now - 36 * 3600) . " ORDER BY kind = 'pinned' DESC, at DESC LIMIT 12")->fetchAll();
    $reads = []; foreach ($p->query('SELECT r.note_id, s.name FROM sw_reads r JOIN sw_staff s ON s.id = r.staff_id')->fetchAll() as $r) $reads[(int) $r['note_id']][] = $r['name'];
    foreach ($notes as &$n) $n['read_by'] = $reads[(int) $n['id']] ?? [];
    $rev = null;
    if (!empty($set['modules']['reviews'])) { $wk = sw_week_start($day); $rv = $set['reviews'][$wk] ?? null; if ($rv) $rev = ['wk' => $wk] + $rv; }
    json_out(['now' => $now, 'day' => $day, 'due' => $due, 'in' => $whos, 'notes' => $notes, 'mod' => $set['modules'], 'reviews' => $rev,
        'open' => $set['open'], 'close' => $set['close']]);
}
if ($a === 'snooze') {
    need($post && $canWork && (bool) $dev);
    $k = (string) ($in['k'] ?? ''); need((bool) preg_match('/^[a-z]+-[\w:-]+$/', $k));
    $mins = max(1, min(10, (int) ($in['mins'] ?? 10)));
    $p->prepare('INSERT INTO sw_due (k, due_at, snooze_until, snooze_by) VALUES (?,?,?,?) ON CONFLICT(k) DO UPDATE SET snooze_until = excluded.snooze_until, snooze_by = excluded.snooze_by')
        ->execute([$k, time(), time() + $mins * 60, $who]);
    sw_audit($who, 'alarm snoozed', $k, '', $mins . ' min', '');
    json_out(['ok' => true]);
}

/* ---------------- sales logs ---------------- */
if ($a === 'sales_cfg') { need($admin || (bool) $dev); $s = sw_settings(); json_out(['channels' => $s['channels'], 'slots' => $s['sales_slots'], 'logged' => array_map(fn($r) => $r['data']['slot'] ?? '', sw_recs('sales', sw_day(time()), sw_day(time())))]); }
if ($a === 'sales_save') {
    need($post && $canWork && sw_mod('sales'));
    $set = sw_settings(); $slot = (string) ($in['slot'] ?? '');
    need(in_array($slot, $set['sales_slots'], true), 'Pick which log this is.');
    $rows = []; $photos = [];
    foreach ($set['channels'] as $c) {
        $n = $c['n']; $r = $in['rows'][$n] ?? null; need(is_array($r), 'Fill in ' . $n . '.');
        $o = (int) ($r['orders'] ?? -1); $t = $r['total'] ?? '';
        need($o >= 0 && is_numeric($t) && (float) $t >= 0, 'Fill in orders and £ for ' . $n . ' (0 if none).');
        $ph = !empty($r['photo']) ? sw_save_photo((string) $r['photo'], 'sales') : '';
        if (!empty($c['photo']) && $ph === '' && !$admin) json_out(['error' => 'Take the photo for ' . $n . '.'], 400);
        $rows[$n] = ['orders' => $o, 'total' => round((float) $t, 2), 'photo' => $ph];
        if ($ph) $photos[] = $ph;
    }
    $day = sw_day(time());
    $p->prepare("DELETE FROM sw_rec WHERE kind = 'sales' AND day = ? AND json_extract(data, '$.slot') = ?")->execute([$day, $slot]);
    sw_rec_add('sales', $who, (int) ($tix['staff_id'] ?? 0), ['slot' => $slot, 'rows' => $rows], $photos, $day);
    $t = sw_sales_day($day);
    json_out(['ok' => true, 'day' => $t]);
}

/* ---------------- cash-up ---------------- */
if ($a === 'cash_cfg') {
    need($admin || (bool) $dev); $day = sw_day(time()); $s = sw_settings(); $sd = sw_sales_day($day);
    json_out(['float' => (float) $s['float'], 'cash_sales' => (float) ($sd['ch']['Cash']['total'] ?? 0), 'petty' => sw_petty_day($day), 'logs' => $sd['logs'], 'done' => count(sw_recs('cashup', $day, $day)) > 0]);
}
if ($a === 'cashup_save') {
    need($post && $canWork && sw_mod('cashup'));
    $day = sw_day(time()); $s = sw_settings();
    $den = ['50', '20', '10', '5', '2', '1', '0.5', '0.2', '0.1', '0.05', '0.02', '0.01']; $cnt = []; $tot = 0.0;
    foreach ($den as $d) { $n = max(0, (int) ($in['count'][$d] ?? 0)); $cnt[$d] = $n; $tot += $n * (float) $d; }
    $tot = round($tot, 2);
    $photo = sw_save_photo((string) ($in['photo'] ?? ''), 'cash');
    if ($photo === '' && !$admin) json_out(['error' => 'Take a photo of the cash bag.'], 400);
    $sd = sw_sales_day($day); $cashSales = (float) ($sd['ch']['Cash']['total'] ?? 0); $petty = sw_petty_day($day);
    $expected = round((float) $s['float'] + $cashSales - $petty, 2); $diff = round($tot - $expected, 2);
    $status = $diff < -2 ? 'short' : ($diff > 2 ? 'over' : 'ok');
    sw_rec_add('cashup', $who, (int) ($tix['staff_id'] ?? 0), ['count' => $cnt, 'total' => $tot, 'expected' => $expected, 'diff' => $diff, 'float' => (float) $s['float'], 'cash_sales' => $cashSales, 'petty' => $petty, 'note' => mb_substr((string) ($in['note'] ?? ''), 0, 300)], [$photo], $day, $status);
    $lw = sw_sales_day(date('Y-m-d', strtotime($day . ' 12:00') - 7 * 86400));
    $chg = $lw['total'] > 0 ? ' (' . ($sd['total'] >= $lw['total'] ? '+' : '') . round(($sd['total'] - $lw['total']) / $lw['total'] * 100) . '% vs last week)' : '';
    sw_push('SnW tonight: £' . number_format($sd['total'], 2) . ' · ' . $sd['orders'] . ' orders', 'Cash ' . ($status === 'ok' ? 'balanced' : ($status === 'short' ? 'SHORT £' . number_format(-$diff, 2) : 'over £' . number_format($diff, 2))) . $chg . ' · cashed up by ' . $who, 'night-' . $day, 0);
    json_out(['ok' => true, 'total' => $tot, 'expected' => $expected, 'diff' => $diff, 'status' => $status]);
}

/* ---------------- money out (petty cash) ---------------- */
if ($a === 'petty_save') {
    need($post && $canWork && sw_mod('petty'));
    $amt = round((float) ($in['amount'] ?? 0), 2); need($amt > 0 && $amt < 1000, 'How much did you take?');
    $what = mb_substr(trim((string) ($in['what'] ?? '')), 0, 200); need($what !== '', 'What did you buy?');
    $photo = sw_save_photo((string) ($in['photo'] ?? ''), 'receipt');
    if ($photo === '' && !$admin) json_out(['error' => 'Take a photo of the receipt.'], 400);
    $lines = sw_lines($in['lines'] ?? []);
    sw_rec_add('petty', $who, (int) ($tix['staff_id'] ?? 0), ['amount' => $amt, 'what' => $what, 'shop' => mb_substr((string) ($in['shop'] ?? ''), 0, 80), 'lines' => $lines], [$photo]);
    sw_stock_add($lines, 1, $who);
    sw_push('SnW: £' . number_format($amt, 2) . ' taken from the till', $what . ' · ' . $who, 'petty', 60);
    json_out(['ok' => true]);
}

/* ---------------- goods in ---------------- */
if ($a === 'goodsin_save') {
    need($post && $canWork && sw_mod('goodsin'));
    $from = mb_substr(trim((string) ($in['from'] ?? '')), 0, 80); need($from !== '', 'Who is it from?');
    $kind = in_array($in['kind'] ?? '', ['supplier', 'post', 'owner', 'shoprun'], true) ? $in['kind'] : 'supplier';
    $photo = !empty($in['photo']) ? sw_save_photo((string) $in['photo'], 'invoice') : '';
    if ($kind === 'supplier' && $photo === '' && !$admin) json_out(['error' => 'Take a photo of the invoice / delivery note.'], 400);
    $lines = sw_lines($in['lines'] ?? []);
    $temp = ($in['temp'] ?? '') === '' ? null : round((float) $in['temp'], 1);
    $problem = mb_substr(trim((string) ($in['problem'] ?? '')), 0, 300);
    sw_rec_add('goodsin', $who, (int) ($tix['staff_id'] ?? 0), ['from' => $from, 'kind' => $kind, 'lines' => $lines, 'temp' => $temp, 'problem' => $problem], $photo ? [$photo] : [], '', $problem !== '' ? 'problem' : '');
    sw_stock_add($lines, 1, $who);
    if ($temp !== null) { $fz = !empty($in['frozen']); $ok = sw_temp_ok('delivery', $temp, $fz ? 'frozen' : ''); $p->prepare('INSERT INTO sw_temps (at, by_name, point, kind, value, ok, action, item) VALUES (?,?,?,?,?,?,?,?)')->execute([time(), $who, 'Delivery: ' . $from, 'delivery', $temp, $ok ? 1 : 0, $ok ? '' : ($problem ?: 'Delivery too warm'), $fz ? 'frozen' : 'chilled']); }
    if ($problem !== '') sw_push('SnW: delivery problem · ' . $from, $problem . ' · ' . $who, 'gi-' . md5($from), 120);
    json_out(['ok' => true]);
}

/* ---------------- daily stock check ---------------- */
if ($a === 'daily_items') {
    need($admin || (bool) $dev);
    $day = sw_day(time());
    $q = $p->prepare("SELECT id FROM sw_counts WHERE kind = 'daily' AND day = ? ORDER BY id DESC LIMIT 1"); $q->execute([$day]); $cid = (int) $q->fetchColumn();
    json_out(['items' => $p->query('SELECT id, name, cat, pack, size, unit, qty FROM sw_items WHERE active = 1 AND daily = 1 ORDER BY cat, name')->fetchAll(), 'done' => $cid > 0]);
}
if ($a === 'daily_save') {
    need($post && $canWork && sw_mod('daily'));
    $lines = is_array($in['lines'] ?? null) ? $in['lines'] : []; need(count($lines) > 0, 'Count the items first.');
    $day = sw_day(time());
    $p->beginTransaction();
    $p->prepare("DELETE FROM sw_count_lines WHERE count_id IN (SELECT id FROM sw_counts WHERE kind = 'daily' AND day = ?)")->execute([$day]);
    $p->prepare("DELETE FROM sw_counts WHERE kind = 'daily' AND day = ?")->execute([$day]);
    $p->prepare('INSERT INTO sw_counts (at, by_name, lines, note, kind, day) VALUES (?,?,?,?,?,?)')->execute([time(), $who, count($lines), '', 'daily', $day]);
    $cid = (int) $p->lastInsertId();
    $l = $p->prepare('INSERT INTO sw_count_lines (count_id, item_id, qty) VALUES (?,?,?)'); $u = $p->prepare('UPDATE sw_items SET qty = ?, counted_at = ?, counted_by = ? WHERE id = ?');
    foreach ($lines as $iid => $q) { if ($q === '' || $q === null) continue; $l->execute([$cid, (int) $iid, (float) $q]); $u->execute([(float) $q, time(), $who, (int) $iid]); }
    $p->commit();
    // Possible loss: usage well above the usual for that item.
    $use = sw_daily_usage(); $odd = [];
    foreach ($use as $iid => $byDay) {
        if (!isset($byDay[$day]) || count($byDay) < 4) continue;
        $prev = array_values(array_diff_key($byDay, [$day => 1])); $avg = array_sum($prev) / count($prev);
        if ($avg > 0 && $byDay[$day] > $avg * 1.6 && $byDay[$day] - $avg >= 1) $odd[] = $p->query('SELECT name FROM sw_items WHERE id = ' . (int) $iid)->fetchColumn() . ' (' . $byDay[$day] . ' vs usual ' . round($avg, 1) . ')';
    }
    if ($odd) sw_push('SnW: stock went down more than usual', implode(', ', array_slice($odd, 0, 5)), 'loss-' . $day, 0);
    json_out(['ok' => true, 'odd' => $odd]);
}

/* ---------------- staff phone: push, rota, time off, availability ---------------- */
if ($a === 'vapid') { require_once dirname(__DIR__) . '/demo-lib/push.php'; json_out(['key' => vapid_keys()['public']]); }
if ($a === 'sub') {
    need($post && $tix && (int) $tix['readonly'], 'Log in on your phone first.', 401);
    $e = (string) ($in['endpoint'] ?? ''); need((bool) preg_match('#^https://#', $e) && strlen($e) < 800);
    $p->prepare('INSERT OR REPLACE INTO sw_subs (endpoint, staff_id, p256dh, auth, at) VALUES (?,?,?,?,?)')->execute([$e, (int) $tix['staff_id'], (string) ($in['keys']['p256dh'] ?? ''), (string) ($in['keys']['auth'] ?? ''), time()]);
    json_out(['ok' => true]);
}
if ($a === 'my') {
    need((bool) $tix, 'Log in first.', 401);
    $sid = (int) $tix['staff_id']; $set = sw_settings(); $today = sw_day(time());
    $mine = fn($k) => array_values(array_filter(sw_recs($k, '2000-01-01', '2999-12-31'), fn($r) => (int) $r['staff_id'] === $sid || (int) ($r['data']['staff_id'] ?? 0) === $sid));
    $shifts = array_values(array_filter(sw_recs('shift', $today, date('Y-m-d', time() + 21 * 86400)), fn($r) => (int) ($r['data']['staff_id'] ?? 0) === $sid));
    $notes = $p->query("SELECT n.*, (SELECT at FROM sw_reads r WHERE r.note_id = n.id AND r.staff_id = $sid) AS read_at FROM sw_notes n WHERE n.kind = 'pinned' ORDER BY n.at DESC LIMIT 20")->fetchAll();
    $hasSub = (int) $p->query("SELECT COUNT(*) FROM sw_subs WHERE staff_id = $sid")->fetchColumn() > 0;
    json_out(['mod' => $set['modules'], 'shifts' => $shifts, 'holidays' => $mine('holiday'), 'avail' => array_slice($mine('avail'), -1), 'certs' => $mine('cert'), 'notes' => $notes, 'push' => $hasSub]);
}
if ($a === 'holiday_req') {
    need($post && (bool) $tix && sw_mod('rota'));
    $f = (string) ($in['from'] ?? ''); $t = (string) ($in['to'] ?? '');
    need(preg_match('/^\d{4}-\d\d-\d\d$/', $f) && preg_match('/^\d{4}-\d\d-\d\d$/', $t) && $t >= $f, 'Pick the dates.');
    $clash = array_filter(sw_recs('shift', $f, $t), fn($r) => (int) ($r['data']['staff_id'] ?? 0) === (int) $tix['staff_id']);
    sw_rec_add('holiday', $tix['name'], (int) $tix['staff_id'], ['from' => $f, 'to' => $t, 'why' => mb_substr((string) ($in['why'] ?? ''), 0, 200), 'clash' => count($clash)], [], $f, 'pending');
    sw_push('SnW: time off request', $tix['name'] . ' · ' . $f . ($t !== $f ? ' to ' . $t : '') . (count($clash) ? ' · clashes with ' . count($clash) . ' booked shift(s)' : ''), 'hol', 30);
    json_out(['ok' => true]);
}
if ($a === 'avail_save') {
    need($post && (bool) $tix && sw_mod('rota'));
    $d = []; foreach ((array) ($in['days'] ?? []) as $k => $v) if (preg_match('/^[1-7]$/', (string) $k)) $d[(string) $k] = mb_substr((string) $v, 0, 30);
    sw_rec_add('avail', $tix['name'], (int) $tix['staff_id'], ['days' => $d, 'note' => mb_substr((string) ($in['note'] ?? ''), 0, 200)], []);
    json_out(['ok' => true]);
}
if ($a === 'read') {
    need($post && (bool) $tix);
    $nid = (int) ($in['id'] ?? 0);
    if ($nid === -1) { sw_rec_add('read', $tix['name'], (int) $tix['staff_id'], ['what' => 'allergens'], []); json_out(['ok' => true]); }
    $p->prepare('INSERT OR IGNORE INTO sw_reads (note_id, staff_id, at) VALUES (?,?,?)')->execute([$nid, (int) $tix['staff_id'], time()]);
    json_out(['ok' => true]);
}
if ($a === 'help') { need($admin || (bool) $dev || (bool) $tix); json_out(['cards' => sw_kv('help', [])]); }
if ($a === 'allergens') { need($admin || (bool) $dev || (bool) $tix); json_out(['list' => sw_kv('allergens', []), 'names' => SW_ALLERGENS]); }
if ($a === 'prep') {
    need($admin || (bool) $dev);
    $set = sw_settings(); $day = sw_day(time()); $dow = date('N', strtotime($day . ' 12:00'));
    $all = []; $same = [];
    foreach (sw_recs('sales', date('Y-m-d', time() - 56 * 86400), $day) as $r) { $o = 0; foreach ($r['data']['rows'] ?? [] as $v) $o += (int) $v['orders']; $all[$r['day']] = ($all[$r['day']] ?? 0) + $o; }
    foreach ($all as $d => $o) if (date('N', strtotime($d . ' 12:00')) === $dow && $d !== $day) $same[] = $o;
    $k = (count($all) >= 7 && count($same) >= 2 && array_sum($all) > 0) ? (array_sum($same) / count($same)) / (array_sum($all) / count($all)) : 1;
    $rows = array_map(fn($x) => ['name' => $x['name'] ?? '', 'unit' => $x['unit'] ?? '', 'amt' => round(((float) ($x['base'] ?? 0)) * $k, 1)], (array) $set['prep']);
    json_out(['rows' => $rows, 'factor' => round($k, 2), 'from_sales' => $k !== 1]);
}

/* ================= owner only ================= */
if (strpos($a, 'adm_') === 0) {
    need($admin, 'Log in to SMR Admin first.', 401);

    if ($a === 'adm_badge') json_out(sw_alerts());

    if ($a === 'adm_now') {
        $in_ = $p->query('SELECT sh.*, s.name, s.ref_photo, (SELECT start_at FROM sw_breaks b WHERE b.shift_id = sh.id AND b.end_at IS NULL) AS brk FROM sw_shifts sh JOIN sw_staff s ON s.id = sh.staff_id WHERE sh.out_at IS NULL AND sh.voided = 0 ORDER BY sh.in_at')->fetchAll();
        $day = sw_day(time()); $since = strtotime($day . ' 06:00');
        $temps = $p->query("SELECT * FROM sw_temps WHERE at >= $since ORDER BY at DESC")->fetchAll();
        $reports = $p->query('SELECT r.*, i.name AS item FROM sw_reports r LEFT JOIN sw_items i ON i.id = r.item_id WHERE r.resolved_at IS NULL ORDER BY r.at DESC LIMIT 40')->fetchAll();
        $flags = $p->query("SELECT sh.*, s.name FROM sw_shifts sh JOIN sw_staff s ON s.id = sh.staff_id WHERE sh.voided = 0 AND sh.flags != '' AND sh.note NOT LIKE '%[ok]%' AND sh.in_at > " . (time() - 14 * 86400) . ' ORDER BY sh.in_at DESC')->fetchAll();
        $exp = $p->query("SELECT b.*, i.name FROM sw_batches b JOIN sw_items i ON i.id = b.item_id WHERE b.done = 0 AND b.expiry <= '" . date('Y-m-d', time() + 3 * 86400) . "' ORDER BY b.expiry")->fetchAll();
        $tasksDone = (int) $p->query("SELECT COUNT(*) FROM sw_done WHERE pkey = 'd$day'")->fetchColumn();
        $tasksAll = (int) $p->query("SELECT COUNT(*) FROM sw_tasks WHERE active = 1 AND freq IN ('open','close','daily')")->fetchColumn();
        $wk = sw_week_start($day);
        $wkShifts = sw_shifts(null, $wk, $day); $wkM = 0; foreach ($wkShifts as $s) $wkM += $s['mins'];
        json_out(['in' => $in_, 'temps' => $temps, 'reports' => $reports, 'flags' => $flags, 'expiry' => $exp, 'clean' => [$tasksDone, $tasksAll],
            'week_mins' => $wkM, 'alerts' => sw_alerts(), 'now' => time(), 'devices' => (int) $p->query('SELECT COUNT(*) FROM sw_devices WHERE revoked = 0')->fetchColumn(),
            'staff' => (int) $p->query('SELECT COUNT(*) FROM sw_staff WHERE active = 1')->fetchColumn()]);
    }

    if ($a === 'adm_sheets') {
        $from = preg_match('/^\d{4}-\d\d-\d\d$/', $_GET['from'] ?? '') ? $_GET['from'] : sw_week_start(sw_day(time()));
        $to = preg_match('/^\d{4}-\d\d-\d\d$/', $_GET['to'] ?? '') ? $_GET['to'] : date('Y-m-d', strtotime($from . ' 12:00') + 6 * 86400);
        $staff = $p->query('SELECT id, name, rate_p, ref_photo, active FROM sw_staff ORDER BY active DESC, name')->fetchAll();
        $wks = []; foreach ($p->query('SELECT * FROM sw_weeks') as $w) $wks[$w['wk']] = (int) $w['approved_at'];
        json_out(['from' => $from, 'to' => $to, 'shifts' => sw_shifts(null, $from, $to), 'staff' => $staff, 'approved' => $wks]);
    }

    if ($a === 'adm_csv') {
        $from = preg_match('/^\d{4}-\d\d-\d\d$/', $_GET['from'] ?? '') ? $_GET['from'] : sw_week_start(sw_day(time()));
        $to = preg_match('/^\d{4}-\d\d-\d\d$/', $_GET['to'] ?? '') ? $_GET['to'] : $from;
        $staff = []; foreach ($p->query('SELECT * FROM sw_staff') as $s) $staff[(int) $s['id']] = $s;
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="snw-hours-' . $from . '-to-' . $to . '.csv"');
        $o = fopen('php://output', 'w');
        fputcsv($o, ['Name', 'NI number', 'Shop day', 'Clock in', 'Clock out', 'Break (min)', 'Paid hours', 'Hourly rate £', 'Pay £', 'Flags']);
        $tot = [];
        foreach (sw_shifts(null, $from, $to) as $r) {
            $s = $staff[(int) $r['staff_id']] ?? []; $h = round($r['mins'] / 60, 2); $rate = ((int) ($s['rate_p'] ?? 0)) / 100;
            fputcsv($o, [$r['name'], $s['ni'] ?? '', $r['day'], date('Y-m-d H:i', (int) $r['in_at']), $r['out_at'] ? date('Y-m-d H:i', (int) $r['out_at']) : 'STILL IN', $r['bmins'], $h, number_format($rate, 2, '.', ''), number_format($h * $rate, 2, '.', ''), $r['flags']]);
            $tot[$r['name']] = ($tot[$r['name']] ?? [0, $rate]); $tot[$r['name']][0] += $r['mins'];
        }
        fputcsv($o, []); fputcsv($o, ['TOTALS']);
        foreach ($tot as $n => $t) { $h = round($t[0] / 60, 2); fputcsv($o, [$n, '', '', '', '', '', $h, number_format($t[1], 2, '.', ''), number_format($h * $t[1], 2, '.', '')]); }
        exit;
    }

    if ($a === 'adm_logs') {
        $k = (string) ($_GET['k'] ?? 'temps'); $days = max(1, min(400, (int) ($_GET['days'] ?? 14))); $since = time() - $days * 86400;
        if ($k === 'temps') json_out(['rows' => $p->query("SELECT * FROM sw_temps WHERE at > $since ORDER BY at DESC LIMIT 800")->fetchAll()]);
        if ($k === 'clean') json_out(['rows' => $p->query("SELECT d.*, t.title, t.freq FROM sw_done d JOIN sw_tasks t ON t.id = d.task_id WHERE d.at > $since ORDER BY d.at DESC LIMIT 800")->fetchAll()]);
        if ($k === 'reports') json_out(['rows' => $p->query("SELECT r.*, i.name AS item FROM sw_reports r LEFT JOIN sw_items i ON i.id = r.item_id WHERE r.at > $since ORDER BY r.at DESC LIMIT 500")->fetchAll()]);
        if ($k === 'waste') json_out(['rows' => $p->query("SELECT w.*, i.name AS item FROM sw_waste w LEFT JOIN sw_items i ON i.id = w.item_id WHERE w.at > $since ORDER BY w.at DESC LIMIT 500")->fetchAll()]);
        if ($k === 'counts') json_out(['rows' => $p->query('SELECT * FROM sw_counts ORDER BY at DESC LIMIT 100')->fetchAll()]);
        if ($k === 'audit') json_out(['rows' => $p->query('SELECT * FROM sw_audit ORDER BY at DESC LIMIT 400')->fetchAll()]);
        if ($k === 'notes') json_out(['rows' => $p->query("SELECT * FROM sw_notes WHERE at > $since OR kind = 'pinned' ORDER BY at DESC LIMIT 200")->fetchAll()]);
        json_out(['rows' => []]);
    }
    if ($a === 'adm_count') {
        $id = (int) ($_GET['id'] ?? 0);
        json_out(['rows' => $p->query("SELECT l.qty, i.name, i.cat, i.pack, i.unit FROM sw_count_lines l JOIN sw_items i ON i.id = l.item_id WHERE l.count_id = $id ORDER BY i.cat, i.name")->fetchAll()]);
    }


    if ($a === 'adm_sales') {
        $day = preg_match('/^\d{4}-\d\d-\d\d$/', $_GET['day'] ?? '') ? $_GET['day'] : sw_day(time());
        $lw = date('Y-m-d', strtotime($day . ' 12:00') - 7 * 86400);
        $series = []; for ($i = 13; $i >= 0; $i--) { $d = date('Y-m-d', strtotime($day . ' 12:00') - $i * 86400); $x = sw_sales_day($d); $series[] = ['day' => $d, 'total' => $x['total'], 'orders' => $x['orders']]; }
        $cash = sw_recs('cashup', $day, $day);
        $waste = (float) $p->query('SELECT COALESCE(SUM(cost),0) FROM sw_waste WHERE at >= ' . strtotime($day . ' 06:00') . ' AND at < ' . (strtotime($day . ' 06:00') + 86400))->fetchColumn();
        json_out(['day' => $day, 'today' => sw_sales_day($day), 'lastweek' => sw_sales_day($lw), 'logs' => sw_recs('sales', $day, $day), 'series' => $series, 'cashup' => $cash, 'petty' => sw_recs('petty', $day, $day), 'waste_cost' => round($waste, 2)]);
    }
    if ($a === 'adm_recs') {
        $k = preg_replace('/[^a-z]/', '', (string) ($_GET['k'] ?? '')); $days = max(1, min(800, (int) ($_GET['days'] ?? 60)));
        json_out(['rows' => array_reverse(sw_recs($k, date('Y-m-d', time() - $days * 86400), '2999-12-31'))]);
    }
    if ($a === 'adm_daily') {
        $items = $p->query('SELECT id, name, cat, daily, qty, cost FROM sw_items WHERE active = 1 ORDER BY daily DESC, cat, name')->fetchAll();
        json_out(['items' => $items, 'usage' => sw_daily_usage()]);
    }
    if ($a === 'adm_orders') {
        $rows = $p->query('SELECT id, name, supplier, pack, unit, qty, min_level, par FROM sw_items WHERE active = 1 AND equip = 0 AND min_level IS NOT NULL AND (qty IS NULL OR qty <= min_level) ORDER BY supplier, name')->fetchAll();
        $use = sw_daily_usage(); $sug = [];
        foreach ($use as $iid => $u) if (count($u) >= 5) $sug[$iid] = round(array_sum($u) / count($u) * 2, 1);   // about two days' use
        json_out(['rows' => $rows, 'suggest_min' => $sug]);
    }
    if ($a === 'adm_compliance') {
        $from = preg_match('/^\d{4}-\d\d-\d\d$/', $_GET['from'] ?? '') ? $_GET['from'] : date('Y-m-d', time() - 6 * 86400);
        $to = preg_match('/^\d{4}-\d\d-\d\d$/', $_GET['to'] ?? '') ? $_GET['to'] : sw_day(time());
        $a0 = strtotime($from . ' 06:00'); $b0 = strtotime($to . ' 06:00') + 86400;
        $tasks = $p->query("SELECT * FROM sw_tasks WHERE active = 1 ORDER BY freq, sort")->fetchAll();
        $done = $p->query("SELECT d.task_id, d.pkey, d.by_name, d.at FROM sw_done d WHERE d.at >= $a0 AND d.at < $b0")->fetchAll();
        $first = (int) $p->query('SELECT MIN(created_at) FROM sw_devices')->fetchColumn();
        json_out(['from' => $from, 'to' => $to, 'since' => $first ? sw_day($first) : sw_day(time()), 'tasks' => $tasks, 'done' => $done,
            'temps' => $p->query("SELECT * FROM sw_temps WHERE at >= $a0 AND at < $b0 ORDER BY at")->fetchAll(),
            'goodsin' => sw_recs('goodsin', $from, $to), 'certs' => sw_recs('cert', '2000-01-01', '2999-12-31'), 'maint' => sw_recs('maint', '2000-01-01', '2999-12-31'),
            'due' => $p->query("SELECT * FROM sw_due WHERE due_at >= $a0 AND due_at < $b0 ORDER BY due_at")->fetchAll(),
            'waste' => $p->query("SELECT w.*, i.name AS item FROM sw_waste w LEFT JOIN sw_items i ON i.id = w.item_id WHERE w.at >= $a0 AND w.at < $b0 ORDER BY w.at")->fetchAll()]);
    }
    if ($a === 'adm_reads') {
        $rows = $p->query('SELECT r.note_id, s.name, r.at FROM sw_reads r JOIN sw_staff s ON s.id = r.staff_id')->fetchAll();
        $al = array_map(fn($r) => ['name' => $r['by_name'], 'at' => (int) $r['at']], sw_recs('read', '2000-01-01', '2999-12-31'));
        json_out(['rows' => $rows, 'allergens' => $al, 'staff' => $p->query('SELECT id, name FROM sw_staff WHERE active = 1')->fetchAll()]);
    }
    if ($a === 'adm_staff') json_out(['staff' => array_map(function ($s) { $s['has_pin'] = $s['pin_hash'] !== ''; unset($s['pin_hash']); return $s; }, $p->query('SELECT * FROM sw_staff ORDER BY active DESC, name')->fetchAll())]);
    if ($a === 'adm_devices') json_out(['devices' => $p->query('SELECT id, name, created_at, last_seen, revoked FROM sw_devices ORDER BY revoked, id DESC')->fetchAll(), 'settings' => sw_settings()]);

    need($post, 'POST only', 405);

    if ($a === 'adm_staff_save') {
        $id = (int) ($in['id'] ?? 0);
        $name = trim((string) ($in['name'] ?? '')); need($name !== '', 'Type their name.');
        $f = ['name' => mb_substr($name, 0, 60)];
        foreach (['role', 'start_date', 'phone', 'email', 'ni', 'dob', 'address', 'emergency', 'notes'] as $c) $f[$c] = mb_substr(trim((string) ($in[$c] ?? '')), 0, 800);
        $f['rate_p'] = (int) round(((float) ($in['rate'] ?? 0)) * 100);
        $u = []; foreach ((array) ($in['usual'] ?? []) as $d => $t) if (preg_match('/^[1-7]$/', (string) $d) && preg_match('/^\d\d:\d\d$/', (string) $t)) $u[(string) $d] = $t;
        $f['usual'] = json_encode($u);
        $f['active'] = isset($in['active']) ? (int) (bool) $in['active'] : 1;
        $pin = (string) ($in['pin'] ?? '');
        if ($pin !== '') {
            need((bool) preg_match('/^\d{4}$/', $pin), 'PIN must be 4 numbers.');
            need(!in_array($pin, ['0000', '1234', '1111', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999', '4321'], true), 'Pick a PIN that is harder to guess.');
            need(!sw_pin_taken($pin, $id), 'Someone else has that PIN. Pick another.');
            $f['pin_hash'] = password_hash($pin, PASSWORD_BCRYPT, ['cost' => 9]);
        }
        if ($id) {
            $old = $p->query('SELECT * FROM sw_staff WHERE id = ' . $id)->fetch();
            if ($old && (int) $old['rate_p'] !== $f['rate_p']) sw_audit('Owner', 'pay rate', $name, number_format($old['rate_p'] / 100, 2), number_format($f['rate_p'] / 100, 2));
            if ($pin !== '') sw_audit('Owner', 'PIN changed', $name, '', '', '');
            $set = implode(', ', array_map(fn($k) => "$k = ?", array_keys($f)));
            $p->prepare("UPDATE sw_staff SET $set WHERE id = ?")->execute([...array_values($f), $id]);
        } else {
            need($pin !== '', 'Give them a 4-number PIN.');
            $f['created_at'] = time();
            $p->prepare('INSERT INTO sw_staff (' . implode(',', array_keys($f)) . ') VALUES (' . implode(',', array_fill(0, count($f), '?')) . ')')->execute(array_values($f));
            sw_audit('Owner', 'staff added', $name, '', '', '');
        }
        json_out(['ok' => true]);
    }
    if ($a === 'adm_pin_suggest') { do { $pin = new_pin(); } while (sw_pin_taken($pin, 0) || preg_match('/^(\d)\1{3}$/', $pin) || $pin === '1234'); json_out(['pin' => $pin]); }
    if ($a === 'adm_staff_del') {
        $id = (int) ($in['id'] ?? 0);
        $p->prepare('UPDATE sw_staff SET active = 0, pin_hash = \'\' WHERE id = ?')->execute([$id]);
        $p->prepare('DELETE FROM sw_tix WHERE staff_id = ?')->execute([$id]);
        sw_audit('Owner', 'staff removed', (string) $p->query('SELECT name FROM sw_staff WHERE id = ' . $id)->fetchColumn(), '', '', '');
        json_out(['ok' => true]);
    }

    if ($a === 'adm_shift_save') {
        $reason = trim((string) ($in['reason'] ?? ''));
        need(mb_strlen($reason) >= 3, 'Say why you are changing it.');
        $id = (int) ($in['id'] ?? 0);
        $tin = strtotime((string) ($in['in'] ?? '')); $tout = ($in['out'] ?? '') !== '' ? strtotime((string) $in['out']) : null;
        need($tin > 0, 'Clock-in time is missing.');
        if ($tout !== null) need($tout > $tin && $tout - $tin < 20 * 3600, 'Clock-out must be after clock-in (and under 20 hours).');
        $bm = max(0, min(600, (int) ($in['break'] ?? -1)));
        if ($id) {
            $old = $p->query('SELECT * FROM sw_shifts WHERE id = ' . $id)->fetch(); need((bool) $old, 'Not found', 404);
            $p->prepare('UPDATE sw_shifts SET in_at = ?, out_at = ?, note = ? WHERE id = ?')->execute([$tin, $tout, trim($old['note'] . ' ' . (!empty($in['okflag']) ? '[ok]' : '')), $id]);
            sw_audit('Owner', 'shift edited', $old['staff_id'] . ':' . $id, date('D d M H:i', (int) $old['in_at']) . ' → ' . ($old['out_at'] ? date('H:i', (int) $old['out_at']) : '—'), date('D d M H:i', $tin) . ' → ' . ($tout ? date('H:i', $tout) : '—'), $reason);
        } else {
            $sid = (int) ($in['staff_id'] ?? 0); need($sid > 0, 'Pick who.');
            $p->prepare('INSERT INTO sw_shifts (staff_id, in_at, out_at, flags, note) VALUES (?,?,?,?,?)')->execute([$sid, $tin, $tout, 'manual', '']);
            $id = (int) $p->lastInsertId();
            sw_audit('Owner', 'shift added by hand', $sid . ':' . $id, '', date('D d M H:i', $tin) . ' → ' . ($tout ? date('H:i', $tout) : '—'), $reason);
        }
        if (isset($in['break']) && $in['break'] !== '' && (int) $in['break'] >= 0) {
            $oldB = (int) $p->query('SELECT COALESCE(SUM(COALESCE(end_at, start_at) - start_at), 0) / 60 FROM sw_breaks WHERE shift_id = ' . $id)->fetchColumn();
            if ($oldB !== $bm) {
                $p->prepare('DELETE FROM sw_breaks WHERE shift_id = ?')->execute([$id]);
                if ($bm > 0) $p->prepare('INSERT INTO sw_breaks (shift_id, start_at, end_at) VALUES (?,?,?)')->execute([$id, $tin + 3600, $tin + 3600 + $bm * 60]);
                sw_audit('Owner', 'break changed', 'shift ' . $id, $oldB . ' min', $bm . ' min', $reason);
            }
        }
        json_out(['ok' => true]);
    }
    if ($a === 'adm_shift_void') {
        $reason = trim((string) ($in['reason'] ?? '')); need(mb_strlen($reason) >= 3, 'Say why you are removing it.');
        $id = (int) ($in['id'] ?? 0); $old = $p->query('SELECT * FROM sw_shifts WHERE id = ' . $id)->fetch(); need((bool) $old, 'Not found', 404);
        $p->prepare('UPDATE sw_shifts SET voided = 1 WHERE id = ?')->execute([$id]);
        sw_audit('Owner', 'shift removed', $old['staff_id'] . ':' . $id, date('D d M H:i', (int) $old['in_at']), '', $reason);
        json_out(['ok' => true]);
    }
    if ($a === 'adm_flag_ok') {
        $id = (int) ($in['id'] ?? 0);
        $p->prepare("UPDATE sw_shifts SET note = TRIM(note || ' [ok]') WHERE id = ?")->execute([$id]);
        sw_audit('Owner', 'flag checked', 'shift ' . $id, '', 'OK', (string) ($in['reason'] ?? ''));
        json_out(['ok' => true]);
    }
    if ($a === 'adm_approve') {
        $wk = (string) ($in['wk'] ?? ''); need((bool) preg_match('/^\d{4}-\d\d-\d\d$/', $wk));
        if (!empty($in['undo'])) $p->prepare('DELETE FROM sw_weeks WHERE wk = ?')->execute([$wk]);
        else $p->prepare('INSERT OR REPLACE INTO sw_weeks (wk, approved_at) VALUES (?, ?)')->execute([$wk, time()]);
        sw_audit('Owner', empty($in['undo']) ? 'week approved' : 'week un-approved', $wk, '', '', '');
        json_out(['ok' => true]);
    }

    if ($a === 'adm_pair_code') {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $p->prepare('DELETE FROM sw_pair WHERE expires < ?')->execute([time()]);
        $p->prepare('INSERT OR REPLACE INTO sw_pair (code, name, expires) VALUES (?,?,?)')->execute([$code, mb_substr(trim((string) ($in['name'] ?? '')) ?: 'Shop tablet', 0, 40), time() + 900]);
        json_out(['code' => $code, 'expires' => time() + 900]);
    }
    if ($a === 'adm_device_revoke') {
        $id = (int) ($in['id'] ?? 0);
        $p->prepare('UPDATE sw_devices SET revoked = ? WHERE id = ?')->execute([empty($in['undo']) ? 1 : 0, $id]);
        sw_audit('Owner', empty($in['undo']) ? 'tablet removed' : 'tablet restored', 'device ' . $id, '', '', '');
        json_out(['ok' => true]);
    }
    if ($a === 'adm_settings') {
        $s = sw_settings();
        foreach (['open', 'close'] as $k) if (preg_match('/^\d\d:\d\d$/', (string) ($in[$k] ?? ''))) $s[$k] = $in[$k];
        if (isset($in['grace'])) $s['grace'] = max(0, min(60, (int) $in['grace']));
        if (isset($in['points']) && is_array($in['points'])) {
            $pts = [];
            foreach ($in['points'] as $pt) { $n = trim((string) ($pt['n'] ?? '')); $k = (string) ($pt['k'] ?? ''); if ($n !== '' && in_array($k, ['fridge', 'freezer', 'hot'], true)) $pts[] = ['n' => mb_substr($n, 0, 40), 'k' => $k]; }
            $s['points'] = $pts;
        }
        if (isset($in['modules']) && is_array($in['modules'])) foreach (SW_MOD_DEFAULT as $k => $_) if (array_key_exists($k, $in['modules'])) $s['modules'][$k] = !empty($in['modules'][$k]) ? 1 : 0;
        foreach (['sales_slots', 'temp_times'] as $k) if (isset($in[$k]) && is_array($in[$k])) { $v = array_values(array_unique(array_filter($in[$k], fn($x) => $x === 'close' || preg_match('/^\d\d:\d\d$/', (string) $x)))); if ($v) $s[$k] = $v; }
        if (isset($in['float'])) $s['float'] = max(0, min(2000, (float) $in['float']));
        if (isset($in['channels']) && is_array($in['channels'])) { $c = []; foreach ($in['channels'] as $x) { $n = mb_substr(trim((string) ($x['n'] ?? '')), 0, 30); if ($n !== '') $c[] = ['n' => $n, 'photo' => !empty($x['photo']) ? 1 : 0, 'help' => mb_substr((string) ($x['help'] ?? ''), 0, 600)]; } if ($c) $s['channels'] = $c; }
        if (isset($in['deliveries']) && is_array($in['deliveries'])) { $d = []; foreach ($in['deliveries'] as $x) { $sup = mb_substr(trim((string) ($x['sup'] ?? '')), 0, 60); if ($sup === '') continue; $d[] = ['sup' => $sup, 'days' => array_values(array_filter((array) ($x['days'] ?? []), fn($v) => preg_match('/^[1-7]$/', (string) $v))), 'from' => preg_match('/^\d\d:\d\d$/', $x['from'] ?? '') ? $x['from'] : '12:00', 'to' => preg_match('/^\d\d:\d\d$/', $x['to'] ?? '') ? $x['to'] : '17:00', 'what' => mb_substr((string) ($x['what'] ?? ''), 0, 200)]; } $s['deliveries'] = $d; }
        if (isset($in['prep']) && is_array($in['prep'])) { $s['prep'] = array_values(array_filter(array_map(fn($x) => ['name' => mb_substr(trim((string) ($x['name'] ?? '')), 0, 60), 'unit' => mb_substr((string) ($x['unit'] ?? ''), 0, 20), 'base' => (float) ($x['base'] ?? 0)], $in['prep']), fn($x) => $x['name'] !== '')); }
        if (isset($in['induction']) && is_array($in['induction'])) $s['induction'] = array_values(array_filter(array_map(fn($x) => mb_substr(trim((string) $x), 0, 120), $in['induction'])));
        if (isset($in['review']) && is_array($in['review']) && preg_match('/^\d{4}-\d\d-\d\d$/', $in['review']['wk'] ?? '')) { $r = $in['review']; $s['reviews'][$r['wk']] = ['target' => max(0, (int) ($r['target'] ?? 0)), 'got' => max(0, (int) ($r['got'] ?? 0)), 'credit' => mb_substr((string) ($r['credit'] ?? ''), 0, 120), 'prize' => mb_substr((string) ($r['prize'] ?? ''), 0, 120)]; }
        sw_kv_set('settings', $s);
        json_out(['ok' => true, 'settings' => $s]);
    }

    if ($a === 'adm_rec_save') {   // rota shifts, certificates, maintenance, holiday decisions
        $k = (string) ($in['kind'] ?? ''); need(in_array($k, ['shift', 'cert', 'maint', 'holiday', 'induction'], true));
        $id = (int) ($in['id'] ?? 0); $data = is_array($in['data'] ?? null) ? $in['data'] : [];
        array_walk_recursive($data, function (&$v) { if (is_string($v)) $v = mb_substr($v, 0, 400); });
        $photo = !empty($in['photo']) ? sw_save_photo((string) $in['photo'], $k) : '';
        $day = (string) ($data['day'] ?? ($data['date'] ?? '')); if (!preg_match('/^\d{4}-\d\d-\d\d$/', $day)) $day = sw_day(time());
        if ($id) {
            $old = $p->query('SELECT * FROM sw_rec WHERE id = ' . $id)->fetch(); need((bool) $old, 'Not found', 404);
            $merged = array_merge(json_decode($old['data'], true) ?: [], $data);
            $ph = json_decode($old['photos'], true) ?: []; if ($photo) $ph[] = $photo;
            $p->prepare('UPDATE sw_rec SET data = ?, photos = ?, status = ?, day = ? WHERE id = ?')->execute([json_encode($merged, JSON_UNESCAPED_UNICODE), json_encode($ph), (string) ($in['status'] ?? $old['status']), $old['kind'] === 'holiday' ? $old['day'] : $day, $id]);
            if ($k === 'holiday') sw_audit('Owner', 'time off ' . ($in['status'] ?? ''), (string) $old['by_name'], '', ($merged['from'] ?? '') . ' to ' . ($merged['to'] ?? ''), '');
        } else {
            sw_rec_add($k, 'Owner', (int) ($data['staff_id'] ?? 0), $data, $photo ? [$photo] : [], $day, (string) ($in['status'] ?? ''));
        }
        json_out(['ok' => true]);
    }
    if ($a === 'adm_rec_del') { $p->prepare("DELETE FROM sw_rec WHERE id = ? AND kind IN ('shift','cert','maint','holiday','induction','avail')")->execute([(int) ($in['id'] ?? 0)]); json_out(['ok' => true]); }
    if ($a === 'adm_help_save') { $c = is_array($in['cards'] ?? null) ? $in['cards'] : []; $o = []; foreach ($c as $i => $x) { $t = mb_substr(trim((string) ($x['title'] ?? '')), 0, 80); if ($t === '') continue; $o[] = ['id' => $i + 1, 'kind' => ($x['kind'] ?? '') === 'how' ? 'how' : 'what', 'title' => $t, 'body' => mb_substr((string) ($x['body'] ?? ''), 0, 3000)]; } sw_kv_set('help', $o); json_out(['ok' => true]); }
    if ($a === 'adm_allergens_save') {
        $l = is_array($in['list'] ?? null) ? $in['list'] : []; $o = [];
        foreach ($l as $x) { $n = mb_substr(trim((string) ($x['name'] ?? '')), 0, 80); if ($n === '') continue; $row = []; foreach (SW_ALLERGENS as $al) { $v = $x['a'][$al] ?? '?'; $row[$al] = in_array($v, ['y', 'n', 'm', '?'], true) ? $v : '?'; } $o[] = ['name' => $n, 'cat' => mb_substr((string) ($x['cat'] ?? ''), 0, 40), 'a' => $row, 'confirmed' => !empty($x['confirmed'])]; }
        sw_kv_set('allergens', $o); sw_audit('Owner', 'allergen matrix saved', '', '', count($o) . ' items', ''); json_out(['ok' => true]);
    }
    if ($a === 'adm_daily_set') { $p->prepare('UPDATE sw_items SET daily = ? WHERE id = ?')->execute([!empty($in['on']) ? 1 : 0, (int) ($in['id'] ?? 0)]); json_out(['ok' => true]); }
    if ($a === 'adm_task_save') {
        $id = (int) ($in['id'] ?? 0); $t = mb_substr(trim((string) ($in['title'] ?? '')), 0, 140); need($t !== '', 'Type the task.');
        $freq = in_array($in['freq'] ?? '', ['open', 'close', 'daily', 'weekly', 'monthly'], true) ? $in['freq'] : 'daily';
        $f = [$t, $freq, mb_substr((string) ($in['area'] ?? ''), 0, 40), !empty($in['photo']) ? 1 : 0];
        if ($id) $p->prepare('UPDATE sw_tasks SET title = ?, freq = ?, area = ?, photo = ? WHERE id = ?')->execute([...$f, $id]);
        else $p->prepare('INSERT INTO sw_tasks (title, freq, area, photo, sort) VALUES (?,?,?,?,?)')->execute([...$f, 500]);
        json_out(['ok' => true]);
    }
    if ($a === 'adm_task_del') { $p->prepare('UPDATE sw_tasks SET active = 0 WHERE id = ?')->execute([(int) ($in['id'] ?? 0)]); json_out(['ok' => true]); }
    if ($a === 'adm_report_done') { $p->prepare('UPDATE sw_reports SET resolved_at = ? WHERE id = ?')->execute([time(), (int) ($in['id'] ?? 0)]); json_out(['ok' => true]); }
    if ($a === 'adm_note_del') { $p->prepare('DELETE FROM sw_notes WHERE id = ?')->execute([(int) ($in['id'] ?? 0)]); json_out(['ok' => true]); }
}

json_out(['error' => 'Unknown action'], 404);

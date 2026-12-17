<?php
/* TutorBook API actions. The browser app calls these by name (assets/js/store.js uses the same names in demo mode). */
declare(strict_types=1);
if (!defined('TB_API')) exit;

const COLLS = ['users', 'families', 'students', 'staff', 'branches', 'programmes', 'groups', 'lessons', 'homework', 'progress', 'reports', 'invoices', 'products', 'orders', 'vouchers', 'enquiries', 'threads', 'messages', 'quizzes', 'decks', 'presets', 'tasks', 'shifts', 'clock', 'leave', 'sickness', 'docs', 'concerns', 'meetings', 'notifications', 'recordings', 'reviews', 'announcements', 'plans', 'resources', 'log', 'settings', 'inbox', 'social', 'reminders', 'applications', 'services', 'bookings'];
const TEACHING = ['lessons', 'homework', 'progress', 'reports', 'threads', 'messages', 'quizzes', 'decks', 'presets', 'tasks', 'meetings', 'notifications', 'recordings', 'plans', 'concerns', 'students', 'groups', 'clock', 'leave', 'sickness', 'docs', 'users'];
/* Which privileges open a whole collection to a staff member (read and write). Mirrors the admin screens in app.js. */
const COLL_PERM = ['enquiries' => ['forms'], 'applications' => ['forms'], 'families' => ['families', 'gdpr', 'billing'], 'students' => ['families'], 'invoices' => ['billing'], 'orders' => ['shop', 'billing'], 'products' => ['shop'], 'vouchers' => ['shop', 'billing'], 'services' => ['bookings', 'shop'], 'bookings' => ['bookings'], 'social' => ['social'], 'reviews' => ['reviews'], 'inbox' => ['enquiries'], 'reports' => ['reports'], 'reminders' => ['reports'], 'concerns' => ['safeguarding'], 'staff' => ['staff'], 'shifts' => ['staff'], 'clock' => ['staff'], 'leave' => ['staff'], 'sickness' => ['staff'], 'docs' => ['staff'], 'groups' => ['classes'], 'lessons' => ['classes'], 'programmes' => ['classes'], 'branches' => ['settings', 'classes'], 'resources' => ['content'], 'announcements' => ['content'], 'settings' => ['settings', 'shop', 'bookings', 'content', 'reports', 'gdpr'], 'log' => ['settings']];
function coll_ok(?array $u, string $c): bool { if (is_owner($u)) return true; foreach (COLL_PERM[$c] ?? [] as $p) if (has_perm($u, $p)) return true; return false; }

function strip_user(array $u): array { unset($u['passHash'], $u['pinHash'], $u['resetHash'], $u['resetUntil']); return $u; }
function family_ids(array $u): array { return $u['familyId'] ? [$u['familyId']] : []; }
function kid_ids(array $u): array { if (!empty($u['studentId'])) return [$u['studentId']]; $f = $u['familyId'] ?? ''; return array_map(fn($s) => $s['id'], where('students', fn($s) => ($s['familyId'] ?? '') === $f)); }
function public_settings(): array { $s = settings(); return array_intersect_key($s, array_flip(['id', 'terms', 'holidayCourses', 'exams', 'bankHolidays', 'notice', 'noticeLink', 'safeguarding', 'policyUrl', 'modules', 'googleRating']))
    + ['booking' => shop_booking_settings(), 'shop' => ['delivery' => shop_settings()['delivery'], 'publishableKey' => keys('stripe')['publishable'] ?? '']]; }
function public_staff(): array { return array_map(fn($s) => array_intersect_key($s, array_flip(['id', 'name', 'role', 'subjects', 'levels', 'colour', 'bio', 'photo', 'sample'])), rows('staff')); }

/* What each person is allowed to see */
function scoped_data(?array $u): array {
    $pub = ['programmes' => rows('programmes'), 'products' => array_map(function ($p) { unset($p['file']); return $p; }, where('products', fn($p) => ($p['active'] ?? true) !== false)), 'announcements' => rows('announcements'), 'resources' => array_map(function ($r) { unset($r['url']); return $r; }, rows('resources')), 'reviews' => rows('reviews'), 'branches' => rows('branches'), 'staff' => public_staff(), 'settings' => [public_settings()], 'quizzes' => rows('quizzes'), 'decks' => rows('decks'), 'services' => where('services', fn($x) => ($x['active'] ?? true) !== false)];
    if (!$u) return $pub;
    if (is_owner($u)) { $out = []; foreach (COLLS as $c) $out[$c] = rows($c); $out['users'] = array_map('strip_user', $out['users']); return $out; }
    if (is_staff($u)) {
        $out = $pub; foreach (TEACHING as $c) $out[$c] = rows($c);
        $out['users'] = array_map('strip_user', rows('users'));
        $out['staff'] = array_map(fn($s) => $s['id'] === ($u['staffId'] ?? '') ? $s : array_intersect_key($s, array_flip(['id', 'name', 'role', 'subjects', 'levels', 'colour', 'bio', 'sample'])), rows('staff'));
        $out['families'] = array_map(fn($f) => array_intersect_key($f, array_flip(['id', 'name', 'parentName', 'phone', 'email', 'consents', 'pickup', 'sample'])), rows('families'));
        $mine = $u['staffId'] ?? '';
        $out['concerns'] = where('concerns', fn($c) => ($c['by'] ?? '') === $mine);
        foreach (['clock', 'leave', 'sickness', 'docs'] as $c) $out[$c] = where($c, fn($r) => ($r['staffId'] ?? '') === $mine);
        $out['shifts'] = rows('shifts'); $out['notifications'] = where('notifications', fn($n) => $n['userId'] === $u['id']);
        /* Shop jobs: every booking (staff run consultations) and orders with a tutor-marking line or a line given to them. */
        $out['bookings'] = rows('bookings');
        $out['orders'] = array_map(function ($o) { unset($o['stripeSession'], $o['feeEst'], $o['method']); return $o; }, where('orders', fn($o) => count(array_filter($o['lines'] ?? [], fn($l) => ($l['queue'] ?? '') === 'tutor' || ($l['assignee'] ?? '') === $mine)) > 0));
        /* Everything their privileges open up, in full. Notifications stay their own. */
        foreach (COLLS as $c) if ($c !== 'users' && $c !== 'notifications' && coll_ok($u, $c)) $out[$c] = rows($c);
        if (has_any_perm($u)) $out['settings'] = rows('settings');
        if (has_perm($u, 'forms')) $out['applications'] = array_map(function ($a) { if (isset($a['cv'])) unset($a['cv']['file']); return $a; }, rows('applications'));
        return $out;
    }
    $kids = kid_ids($u); $fid = $u['familyId'] ?? '';
    $trimLesson = function ($l) use ($kids) { $l['studentIds'] = array_values(array_intersect($l['studentIds'] ?? [], $kids)); foreach (['attendance', 'notes'] as $k) $l[$k] = array_intersect_key($l[$k] ?? [], array_flip($kids)); unset($l['transcript'], $l['board']); return $l; };
    $lessons = array_map($trimLesson, where('lessons', fn($l) => count(array_intersect($l['studentIds'] ?? [], $kids)) > 0));
    $lessonIds = array_map(fn($l) => $l['id'], $lessons);
    $threads = where('threads', fn($t) => ($t['familyId'] ?? '') === $fid || in_array($u['id'], $t['members'] ?? [], true));
    $tids = array_map(fn($t) => $t['id'], $threads);
    return $pub + [
        'users' => [strip_user($u)],
        'families' => where('families', fn($f) => $f['id'] === $fid),
        'students' => where('students', fn($s) => in_array($s['id'], $kids, true) || ($u['role'] === 'parent' && ($s['familyId'] ?? '') === $fid)),
        'groups' => array_map(function ($g) use ($kids) { $g['studentIds'] = array_values(array_intersect($g['studentIds'] ?? [], $kids)); return $g; }, where('groups', fn($g) => count(array_intersect($g['studentIds'] ?? [], $kids)) > 0)),
        'lessons' => $lessons,
        'homework' => array_map(function ($h) use ($kids) { $h['subs'] = array_intersect_key($h['subs'] ?? [], array_flip($kids)); $h['studentIds'] = array_values(array_intersect($h['studentIds'] ?? [], $kids)); return $h; }, where('homework', fn($h) => count(array_intersect($h['studentIds'] ?? [], $kids)) > 0)),
        'progress' => where('progress', fn($p) => in_array($p['studentId'] ?? '', $kids, true)),
        'reports' => where('reports', fn($p) => in_array($p['studentId'] ?? '', $kids, true)),
        'invoices' => $u['role'] === 'parent' ? where('invoices', fn($i) => ($i['familyId'] ?? '') === $fid) : [],
        'threads' => $threads,
        'messages' => where('messages', fn($m) => in_array($m['threadId'] ?? '', $tids, true)),
        'notifications' => where('notifications', fn($n) => $n['userId'] === $u['id']),
        'enquiries' => array_map(fn($e) => array_intersect_key($e, array_flip(['id', 'kind', 'topic', 'at', 'status', 'userId'])), where('enquiries', fn($e) => ($e['userId'] ?? '') === $u['id'])),
        'recordings' => where('recordings', fn($r) => in_array($r['lessonId'] ?? '', $lessonIds, true)),
        'bookings' => $u['role'] === 'parent' ? where('bookings', fn($b) => ($fid && ($b['familyId'] ?? '') === $fid) || ($b['userId'] ?? '') === $u['id']) : [],
        'orders' => $u['role'] === 'parent' ? array_map(function ($o) { unset($o['stripeSession'], $o['feeEst']); return $o; }, where('orders', fn($o) => ($fid && ($o['familyId'] ?? '') === $fid) || ($o['userId'] ?? '') === $u['id'])) : [],
    ];
}

/* What each person is allowed to change through the generic put/del */
function can_write(array $u, string $c, ?array $old, ?array $new): bool {
    if (is_owner($u)) return true;
    $staffId = $u['staffId'] ?? ''; $kids = kid_ids($u); $fid = $u['familyId'] ?? '';
    if (is_staff($u)) {
        if ($c === 'users') {
            /* Roles and privileges only change through setPerms (owner). Staff may update their own row; the staff privilege
               allows other staff details; families or GDPR allow removing family logins. */
            $same = $old && $new && ($new['role'] ?? '') === ($old['role'] ?? '') && json_encode($new['perms'] ?? null) === json_encode($old['perms'] ?? null);
            if (!$new) return $old && in_array($old['role'] ?? '', ['parent', 'student'], true) && (has_perm($u, 'gdpr') || has_perm($u, 'families'));
            return $same && ($old['id'] === $u['id'] || has_perm($u, 'staff') || (in_array($old['role'] ?? '', ['parent', 'student'], true) && has_perm($u, 'families')));
        }
        if (coll_ok($u, $c)) return true;
        if (in_array($c, ['clock', 'leave', 'sickness', 'docs'], true)) return ($new['staffId'] ?? $old['staffId'] ?? '') === $staffId && (!$old || ($old['status'] ?? '') === ($new['status'] ?? ''));
        if ($c === 'concerns') return !$old && $new && ($new['by'] ?? '') === $staffId;
        if ($c === 'students') return $old !== null && $new !== null;
        return in_array($c, TEACHING, true);
    }
    $row = $new ?? $old ?? [];
    switch ($c) {
        case 'users': return $old && $old['id'] === $u['id'] && $new && ($new['role'] ?? '') === $u['role'];
        case 'notifications': return ($row['userId'] ?? '') === $u['id'];
        case 'families': return $u['role'] === 'parent' && $old && $old['id'] === $fid && $new && ($new['credit'] ?? 0) === ($old['credit'] ?? 0);
        case 'students': return ($u['role'] === 'parent' && ($row['familyId'] ?? '') === $fid && (!$old || ($new && ($new['points'] ?? 0) === ($old['points'] ?? 0)))) || ($old && in_array($old['id'], $kids, true) && $new && ($new['points'] ?? 0) - ($old['points'] ?? 0) <= 50);
        case 'homework': return $old && $new && count(array_intersect($old['studentIds'] ?? [], $kids)) > 0 && json_encode(array_diff_key($new, ['subs' => 1, 'updatedAt' => 1])) === json_encode(array_diff_key($old, ['subs' => 1, 'updatedAt' => 1]));
        case 'messages': return !$old && in_array($row['threadId'] ?? '', array_map(fn($t) => $t['id'], where('threads', fn($t) => ($t['familyId'] ?? '') === $fid || in_array($u['id'], $t['members'] ?? [], true))), true);
        case 'threads': return ($row['familyId'] ?? '') === $fid;
        case 'reports': return !$old && ($row['kind'] ?? '') === 'mock' && in_array($row['studentId'] ?? '', $kids, true);
        case 'enquiries': return !$old;
        case 'lessons': return $old && $new && count(array_intersect($old['studentIds'] ?? [], $kids)) > 0 && array_diff_key($new, ['status' => 1, 'cancelledBy' => 1, 'moveRequest' => 1, 'updatedAt' => 1]) == array_diff_key($old, ['status' => 1, 'cancelledBy' => 1, 'moveRequest' => 1, 'updatedAt' => 1]);
    }
    return false;
}

/* Business rules mirrored from Logic in store.js */
function invoice_draft(string $fid, string $month): array {
    $b = brand(); $sib = (int)($b['money']['siblingDiscount'] ?? 0);
    $kids = where('students', fn($s) => ($s['familyId'] ?? '') === $fid); usort($kids, fn($a, $b2) => strcmp($a['createdAt'] ?? '', $b2['createdAt'] ?? ''));
    $lines = [];
    foreach ($kids as $idx => $k) {
        $by = [];
        foreach (where('lessons', fn($l) => in_array($k['id'], $l['studentIds'] ?? [], true) && substr($l['start'], 0, 7) === $month && ($l['status'] ?? '') !== 'cancelled') as $l) {
            $p = $l['programmeId']; $by[$p] = $by[$p] ?? ['n' => 0, 'h' => 0.0, 'rate' => (int)(get('programmes', $p)['rate'] ?? 0)];
            $by[$p]['n']++; $by[$p]['h'] += (strtotime($l['end']) - strtotime($l['start'])) / 3600;
        }
        foreach ($by as $pid => $v) {
            $amount = (int)round($v['h'] * $v['rate']);
            $lines[] = ['desc' => $k['name'] . ': ' . (get('programmes', $pid)['name'] ?? 'Lessons') . " ({$v['n']} lesson" . ($v['n'] > 1 ? 's' : '') . ", {$v['h']} h)", 'amount' => $amount];
            if ($idx > 0 && $sib) $lines[] = ['desc' => "Sibling discount {$sib}% ({$k['name']})", 'amount' => -(int)round($amount * $sib / 100)];
        }
    }
    $sub = array_sum(array_column($lines, 'amount'));
    $f = get('families', $fid); $credit = min((int)($f['credit'] ?? 0), max(0, $sub));
    if ($credit > 0) $lines[] = ['desc' => 'Account credit', 'amount' => -$credit, 'credit' => $credit];
    return ['familyId' => $fid, 'month' => $month, 'lines' => $lines, 'total' => $sub - $credit];
}

function stripe_checkout(int $amount, string $name, array $meta, ?string $email, string $back): string {
    $k = keys('stripe'); if (empty($k['secret'])) fail('Card payments are not set up yet. Please pay by bank transfer.', 503);
    $r = http('POST', 'https://api.stripe.com/v1/checkout/sessions', ['Authorization: Bearer ' . $k['secret']], [
        'mode' => 'payment', 'success_url' => TB_APP_URL . '/' . $back . '?paid=1', 'cancel_url' => TB_APP_URL . '/' . $back,
        'line_items' => [['quantity' => 1, 'price_data' => ['currency' => 'gbp', 'unit_amount' => $amount, 'product_data' => ['name' => $name]]]],
        'metadata' => $meta, 'customer_email' => $email ?: null, 'payment_method_types' => ['card'],
    ], true);
    if (empty($r['json']['url'])) { error_log('Stripe: ' . $r['raw']); fail('The payment page could not be opened. Please try again.', 502); }
    return $r['json']['url'];
}

$A = [];
$A['ping'] = fn($d) => ['ok' => true, 'app' => 'tutorbook', 'csrf' => $_SESSION['csrf'], 'session' => session_info()];
$A['sync'] = fn($d) => ['data' => scoped_data(me()), 'session' => session_info()];

$A['login'] = function ($d) {
    rate_limit('login', 8, 600, 'Too many tries. Wait ten minutes and try again.');
    $email = strtolower(norm($d['email'] ?? ''));
    $u = first_where('users', fn($x) => strtolower($x['email'] ?? '') === $email);
    if (!$u || empty($u['passHash']) || !password_verify((string)($d['password'] ?? ''), $u['passHash'])) fail('That email and password do not match.', 401);
    session_regenerate_id(true); $_SESSION['userId'] = $u['id'];
    return ['session' => session_info()];
};
$A['loginPin'] = function ($d) {
    rate_limit('pin', 10, 600, 'Too many tries. Wait ten minutes and try again.');
    $u = first_where('users', fn($x) => ($x['staffId'] ?? '') === ($d['staffId'] ?? '-'));
    if (!$u || empty($u['pinHash']) || !password_verify((string)($d['pin'] ?? ''), $u['pinHash'])) fail('Wrong PIN.', 401);
    session_regenerate_id(true); $_SESSION['userId'] = $u['id'];
    return ['session' => session_info()];
};
$A['logout'] = function ($d) { unset($_SESSION['userId']); session_regenerate_id(true); return ['ok' => true]; };
$A['forgot'] = function ($d) {
    rate_limit('forgot', 5, 3600);
    $email = strtolower(norm($d['email'] ?? ''));
    $u = first_where('users', fn($x) => strtolower($x['email'] ?? '') === $email);
    if ($u) { $t = bin2hex(random_bytes(20)); $u['resetHash'] = hash('sha256', $t); $u['resetUntil'] = time() + 3600; put('users', $u); send_mail($u['email'], 'Reset your TutorBook password', "Hello,\n\nUse this link within an hour to choose a new password:\n" . TB_APP_URL . "/#/login?reset=$t&u={$u['id']}\n\nIf you did not ask for this, ignore this email."); }
    return ['ok' => true];
};
$A['resetPassword'] = function ($d) {
    $u = get('users', (string)($d['u'] ?? '')); $pw = (string)($d['password'] ?? '');
    if (!$u || empty($u['resetHash']) || $u['resetUntil'] < time() || !hash_equals($u['resetHash'], hash('sha256', (string)($d['token'] ?? '')))) fail('That link has expired. Ask for a new one.');
    if (strlen($pw) < 8) fail('Use at least 8 characters.');
    $u['passHash'] = password_hash($pw, PASSWORD_BCRYPT); unset($u['resetHash'], $u['resetUntil']); put('users', $u);
    return ['ok' => true];
};
$A['changePassword'] = function ($d) { $u = need('any'); if (strlen((string)($d['password'] ?? '')) < 8) fail('Use at least 8 characters.'); $u['passHash'] = password_hash((string)$d['password'], PASSWORD_BCRYPT); put('users', $u); return ['ok' => true]; };
$A['setPin'] = function ($d) { $u = need_perm('staff'); $t = get('users', (string)($d['userId'] ?? '')); if (!$t || !preg_match('/^\d{4,6}$/', (string)($d['pin'] ?? ''))) fail('PINs are 4 to 6 digits.'); $t['pinHash'] = password_hash((string)$d['pin'], PASSWORD_BCRYPT); put('users', $t); return ['ok' => true]; };

$A['put'] = function ($d) {
    $u = need('any'); $c = (string)($d['c'] ?? ''); $obj = $d['obj'] ?? null;
    if (!in_array($c, COLLS, true) || !is_array($obj)) fail('Not allowed.', 403);
    $old = isset($obj['id']) ? get($c, (string)$obj['id']) : null;
    if ($c === 'users') { foreach (['passHash', 'pinHash', 'resetHash', 'password', 'pin'] as $k) unset($obj[$k]); if ($old) $obj = array_merge(array_intersect_key($old, array_flip(['passHash', 'pinHash'])), $obj); }
    if ($c === 'settings') { $obj['id'] = 'settings'; $old = get('settings', 'settings'); }
    if (!can_write($u, $c, $old, $obj)) fail('You do not have permission to change that.', 403);
    $row = put($c, $obj);
    put('log', ['at' => iso(), 'by' => $u['id'], 'what' => ($old ? 'update ' : 'add ') . $c, 'id' => $row['id']]);
    return ['obj' => $c === 'users' ? strip_user($row) : $row];
};
$A['del'] = function ($d) {
    $u = need('any'); $c = (string)($d['c'] ?? ''); $old = get($c, (string)($d['id'] ?? ''));
    if (!in_array($c, COLLS, true) || !$old) fail('Not found.', 404);
    if (!can_write($u, $c, $old, null)) fail('You do not have permission to delete that.', 403);
    del($c, $old['id']); put('log', ['at' => iso(), 'by' => $u['id'], 'what' => 'delete ' . $c, 'id' => $old['id']]);
    return ['ok' => true];
};

/* Every public and portal form saves here. Known fields are kept, plus any other simple field the form sent, so new
   forms (and the live chat) land in the admin forms inbox without changing this file. */
const FORM_RESERVED = ['id', 'status', 'readBy', 'notes', 'assignee', 'history', 'replies', 'stage', 'interviewAt', 'createdAt', 'updatedAt', 'website', 'cv', 'cvFile', 'at', 'sample'];
function form_clean(array $d, int $max = 40): array {
    $out = [];
    foreach ($d as $k => $v) {
        if (count($out) >= $max || !is_string($k) || !preg_match('/^[a-zA-Z][a-zA-Z0-9]{0,30}$/', $k) || in_array($k, FORM_RESERVED, true)) continue;
        if (is_string($v)) $out[$k] = mb_substr(trim($v), 0, 4000);
        elseif (is_int($v) || is_float($v) || is_bool($v)) $out[$k] = $v;
        elseif (is_array($v) && array_is_list($v)) $out[$k] = array_slice(array_map(fn($x) => mb_substr((string)$x, 0, 80), array_filter($v, 'is_string')), 0, 30);
    }
    return $out;
}
const FORM_WORDS = ['trial' => 'free trial request', 'callback' => 'callback request', 'partner' => 'school enquiry', 'mentoring' => 'mentoring enquiry', 'contact' => 'contact form', 'message' => 'message', 'newsletter' => 'newsletter sign-up', 'notify' => 'notify me request', 'resource' => 'free resource request', 'levelcheck' => 'level check result', 'referral' => 'referral', 'gdpr-erasure' => 'data deletion request', 'gdpr-access' => 'data copy request', 'portal' => 'parent portal request', 'chat' => 'live chat'];
$A['enquiry'] = function ($d) {
    rate_limit('enquiry', 12, 3600, 'Thanks, we already have your message. We will be in touch soon.');
    if (!empty($d['website'])) return ['ok' => true];
    $e = form_clean(is_array($d) ? $d : []);
    $e['kind'] = preg_replace('/[^a-z0-9-]/', '', strtolower((string)($e['kind'] ?? 'contact'))) ?: 'contact';
    if (empty($e['email']) && empty($e['phone'])) fail('Please give an email address or phone number so we can reply.');
    if (!empty($e['email']) && !filter_var($e['email'], FILTER_VALIDATE_EMAIL)) fail('Please check the email address.');
    $u = me(); if ($u) { $e['userId'] = $u['id']; if (!empty($u['familyId'])) $e['familyId'] = $u['familyId']; } else unset($e['userId'], $e['familyId']);
    $e['status'] = 'new'; $e['at'] = iso(); $e['readBy'] = new stdClass(); $e = put('enquiries', $e);
    $who = $e['name'] ?? $e['email'] ?? 'a visitor';
    notify_perm('forms', 'New ' . (FORM_WORDS[$e['kind']] ?? $e['kind']) . ' from ' . $who, '#/admin/forms?id=' . $e['id']);
    $to = brand()['contact']['email'] ?? ''; if ($to && ($e['kind'] ?? '') !== 'newsletter') send_mail($to, 'New ' . (FORM_WORDS[$e['kind']] ?? 'form') . ': ' . $who, "A new form is in the TutorBook forms inbox:\n" . TB_APP_URL . '/#/admin/forms?id=' . $e['id']);
    $out = ['ok' => true, 'id' => $e['id']];
    if (($e['kind'] ?? '') === 'resource' && !empty($e['resourceId'])) { $r = get('resources', (string)$e['resourceId']); if ($r && !empty($r['url'])) $out['url'] = $r['url']; }
    return $out;
};
/* Tutor application from #/careers. The CV (PDF or Word, up to 2 MB) is kept in the private folder, not in uploads/. */
$A['apply'] = function ($d) {
    rate_limit('apply', 5, 3600, 'Thanks, we already have your application.');
    if (!empty($d['website'])) return ['ok' => true];
    $a = form_clean(is_array($d) ? $d : [], 50);
    foreach (['name', 'email', 'phone'] as $k) if (empty($a[$k])) fail('Please fill in your name, email and phone.');
    if (!filter_var($a['email'], FILTER_VALIDATE_EMAIL)) fail('Please check the email address.');
    $cv = null;
    if (!empty($d['cvFile']['data'])) {
        if (!preg_match('#^data:([a-z0-9.+/-]+);base64,(.+)$#i', (string)$d['cvFile']['data'], $m)) fail('That CV could not be read.');
        $ok = ['application/pdf' => 'pdf', 'application/msword' => 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx'];
        $bin = base64_decode($m[2], true); if ($bin === false || strlen($bin) > 2 * 1024 * 1024) fail('Please send a CV up to 2 MB.');
        $real = finfo_buffer(finfo_open(FILEINFO_MIME_TYPE), $bin);
        if (!isset($ok[$real]) && !($real === 'application/zip' && str_ends_with(strtolower((string)($d['cvFile']['name'] ?? '')), '.docx'))) fail('Please send your CV as a PDF or Word file.');
        $ext = $ok[$real] ?? 'docx'; $file = bin2hex(random_bytes(12)) . '.' . $ext;
        file_put_contents(tb_private('cv') . '/' . $file, $bin);
        $cv = ['name' => mb_substr(basename((string)($d['cvFile']['name'] ?? 'cv.' . $ext)), 0, 120), 'size' => strlen($bin), 'type' => $real, 'file' => $file];
    }
    $a = put('applications', $a + ['kind' => 'application', 'cv' => $cv, 'at' => iso(), 'status' => 'new', 'stage' => 'new', 'readBy' => new stdClass(), 'notes' => []]);
    notify_perm('forms', 'New tutor application from ' . $a['name'], '#/admin/forms?id=' . $a['id']);
    send_mail($a['email'], 'We have your application', "Hello " . explode(' ', $a['name'])[0] . ",\n\nThank you for applying to tutor with TutorBook. We read every application and reply within a week.\n\nTutorBook");
    return ['ok' => true, 'id' => $a['id']];
};
$A['formFile'] = function ($d) {
    need_perm('forms'); $a = get('applications', (string)($d['id'] ?? ''));
    if (!$a || empty($a['cv']['file'])) fail('No CV on this application.', 404);
    $path = tb_private('cv') . '/' . basename((string)$a['cv']['file']); if (!is_file($path)) fail('The CV file is missing.', 404);
    return ['name' => $a['cv']['name'], 'url' => 'data:' . ($a['cv']['type'] ?: 'application/octet-stream') . ';base64,' . base64_encode((string)file_get_contents($path))];
};
/* Reply to a form by email from the forms inbox. */
$A['formReply'] = function ($d) {
    $u = need_perm('forms'); $c = ($d['coll'] ?? '') === 'applications' ? 'applications' : 'enquiries';
    $r = get($c, (string)($d['id'] ?? '')); $text = norm($d['text'] ?? ''); $subject = mb_substr(norm($d['subject'] ?? '') ?: 'Your message to TutorBook', 0, 150);
    if (!$r) fail('Not found.', 404); if (empty($r['email'])) fail('This form has no email address. Call them instead.'); if ($text === '') fail('Write a reply first.');
    if (!send_mail((string)$r['email'], $subject, $text)) fail('The email could not be sent. Check the email settings in Settings and keys.', 502);
    $r['replies'] = array_merge($r['replies'] ?? [], [['at' => iso(), 'by' => $u['id'], 'byName' => $u['name'], 'subject' => $subject, 'text' => $text]]);
    if (($r['status'] ?? 'new') === 'new') $r['status'] = 'in_progress';
    put($c, $r);
    return ['ok' => true, 'refresh' => true];
};
/* Owner only: a staff member's role and privileges. perms null means "use the role preset". */
$A['setPerms'] = function ($d) {
    $u = need('owner'); $t = get('users', (string)($d['userId'] ?? ''));
    if (!$t || !is_staff($t)) fail('Staff member not found.', 404);
    $role = (string)($d['role'] ?? '');
    if ($role !== '') {
        if (!in_array($role, ['tutor', 'office', 'manager', 'owner'], true)) fail('Unknown role.');
        if ($t['id'] === $u['id'] && $role !== 'owner') fail('You cannot remove your own owner role.');
        $t['role'] = $role; if (!empty($t['staffId']) && ($s = get('staff', $t['staffId']))) { $s['role'] = $role; put('staff', $s); }
    }
    if (array_key_exists('perms', $d)) { if ($d['perms'] === null) unset($t['perms']); elseif (is_array($d['perms'])) $t['perms'] = array_values(array_intersect($d['perms'], PERM_KEYS)); }
    put('users', $t); put('log', ['at' => iso(), 'by' => $u['id'], 'what' => 'privileges', 'id' => $t['id']]);
    return ['ok' => true, 'refresh' => true];
};
$A['signup'] = function ($d) {
    rate_limit('signup', 5, 3600);
    $email = strtolower(norm($d['email'] ?? '')); if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Check the email address.');
    if (first_where('users', fn($u) => strtolower($u['email'] ?? '') === $email)) fail('An account with that email already exists. Try signing in.');
    if (strlen((string)($d['password'] ?? '')) < 8) fail('Use at least 8 characters for the password.');
    $credit = (int)(brand()['money']['referralCredit'] ?? 0);
    $fam = ['name' => (explode(' ', norm($d['parentName'] ?? ''))[count(explode(' ', norm($d['parentName'] ?? ''))) - 1] ?? 'New') . ' family', 'parentName' => norm($d['parentName'] ?? ''), 'email' => $email, 'phone' => norm($d['phone'] ?? ''), 'credit' => 0, 'referralCode' => 'TB' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 5)), 'consents' => []];
    if (!empty($d['ref'])) { $r = first_where('families', fn($f) => ($f['referralCode'] ?? '') === strtoupper((string)$d['ref'])); if ($r) { $r['credit'] = ($r['credit'] ?? 0) + $credit; put('families', $r); $fam['credit'] = $credit; $fam['referredBy'] = $r['id']; } }
    $fam = put('families', $fam);
    if (!empty($d['childName'])) put('students', ['familyId' => $fam['id'], 'name' => norm($d['childName']), 'year' => norm($d['year'] ?? ''), 'subjects' => [], 'points' => 0, 'badges' => []]);
    $u = put('users', ['role' => 'parent', 'name' => $fam['parentName'], 'email' => $email, 'familyId' => $fam['id'], 'passHash' => password_hash((string)$d['password'], PASSWORD_BCRYPT)]);
    session_regenerate_id(true); $_SESSION['userId'] = $u['id'];
    notify_role('admin', 'New family sign-up: ' . $fam['parentName'], '#/admin/families');
    return ['ok' => true, 'session' => session_info(), 'refresh' => true];
};

$A['generateInvoices'] = function ($d) {
    need_perm('billing'); $month = (string)($d['month'] ?? ''); if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Choose a month.');
    $made = 0;
    foreach (rows('families') as $f) {
        if (first_where('invoices', fn($i) => ($i['familyId'] ?? '') === $f['id'] && ($i['month'] ?? '') === $month)) continue;
        $dr = invoice_draft($f['id'], $month); if (!$dr['lines']) continue;
        $used = 0; foreach ($dr['lines'] as $l) $used += $l['credit'] ?? 0;
        if ($used) { $f['credit'] -= $used; put('families', $f); }
        $inv = put('invoices', $dr + ['number' => 'TB-' . str_replace('-', '', $month) . '-' . str_pad((string)(count(rows('invoices')) + 1), 3, '0', STR_PAD_LEFT), 'status' => $dr['total'] > 0 ? 'due' : 'paid', 'due' => $month . '-07']);
        notify_family($f['id'], 'Invoice ' . $inv['number'] . ' for ' . money_fmt($inv['total']) . ' is ready', '#/portal/billing');
        if (!empty($f['email'])) send_mail($f['email'], 'Your TutorBook invoice ' . $inv['number'], 'Hello ' . ($f['parentName'] ?? '') . ",\n\nYour invoice for $month is " . money_fmt($inv['total']) . ".\nView and pay it here: " . TB_APP_URL . "/#/portal/billing\n\nThank you.");
        $made++;
    }
    return ['made' => $made, 'refresh' => true];
};
$A['payInvoice'] = function ($d) {
    $u = need('any'); $i = get('invoices', (string)($d['id'] ?? ''));
    if (!$i || ($i['familyId'] ?? '') !== ($u['familyId'] ?? '-')) fail('Invoice not found.', 404);
    if ($i['status'] === 'paid') return ['ok' => true];
    return ['url' => stripe_checkout((int)$i['total'], 'TutorBook invoice ' . $i['number'], ['kind' => 'invoice', 'id' => $i['id']], $u['email'] ?? null, '#/portal/billing')];
};
$A['ddSetup'] = function ($d) {
    $u = need('any'); $k = keys('gocardless'); if (empty($k['token'])) fail('Direct Debit is not set up yet. Ask the office.', 503);
    $r = http('POST', 'https://api.gocardless.com/billing_requests', ['Authorization: Bearer ' . $k['token'], 'GoCardless-Version: 2015-07-06'], ['billing_requests' => ['mandate_request' => ['scheme' => 'bacs'], 'metadata' => ['familyId' => $u['familyId'] ?? '']]]);
    $br = $r['json']['billing_requests']['id'] ?? null; if (!$br) fail('Direct Debit could not be started.', 502);
    $f = http('POST', 'https://api.gocardless.com/billing_request_flows', ['Authorization: Bearer ' . $k['token'], 'GoCardless-Version: 2015-07-06'], ['billing_request_flows' => ['redirect_uri' => TB_APP_URL . '/#/portal/billing', 'exit_uri' => TB_APP_URL . '/#/portal/billing', 'links' => ['billing_request' => $br]]]);
    return ['url' => $f['json']['billing_request_flows']['authorisation_url'] ?? ''];
};
/* Older resources-page basket (redirect checkout). Builds the order the same way as the new shop. */
$A['checkoutOrder'] = function ($d) {
    rate_limit('checkout', 30, 3600, 'Too many tries. Please call the centre and we will help.');
    $email = shop_need_email($d['email'] ?? '');
    $q = shop_quote($d['items'] ?? [], 'collect', $d['voucher'] ?? ''); if ($q['errors']) fail($q['errors'][0]); if (!$q['lines']) fail('Your basket is empty.');
    $o = shop_make_order(array_map(fn($l) => $l + ['queue' => null, 'assignee' => null, 'status' => 'new'], $q['lines']), $q, $q['delivery'], null, $email, $email, '');
    if ($o['total'] <= 0) return ['ok' => true, 'order' => shop_trim(shop_mark_paid($o, 'none', 'Website'))];
    return ['url' => stripe_checkout((int)$o['total'], 'TutorBook shop order ' . $o['number'], ['kind' => 'order', 'id' => $o['id']], $email, '#/resources')];
};
$A['buyVoucher'] = function ($d) {
    $value = (int)($d['value'] ?? 0); if ($value < 500 || $value > 50000) fail('Choose a value between £5 and £500.');
    $v = put('vouchers', ['code' => 'TB' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 6)), 'value' => $value, 'from' => norm($d['from'] ?? ''), 'to' => norm($d['to'] ?? ''), 'email' => norm($d['email'] ?? ''), 'used' => true, 'pending' => true]);
    return ['url' => stripe_checkout($value, 'TutorBook gift voucher', ['kind' => 'voucher', 'id' => $v['id']], $v['email'] ?: null, '#/refer')];
};

/* ---------- Video (Daily) ---------- */
$A['dailyRoom'] = function ($d) {
    $u = need('any'); $k = keys('daily');
    $lesson = !empty($d['lessonId']) ? get('lessons', (string)$d['lessonId']) : null; $meeting = !empty($d['meetingId']) ? get('meetings', (string)$d['meetingId']) : null;
    $rec = $lesson ?? $meeting; if (!$rec) fail('Lesson not found.', 404);
    if ($lesson && !is_staff($u) && !count(array_intersect($lesson['studentIds'] ?? [], kid_ids($u)))) fail('This lesson is not on your timetable.', 403);
    if ($meeting && !is_staff($u)) fail('Staff only.', 403);
    if (empty($k['apiKey']) || empty($k['domain'])) return ['demo' => true];
    $name = preg_replace('/[^a-z0-9-]/', '', strtolower($rec['roomName'] ?? ('tb-' . $rec['id'])));
    $auth = ['Authorization: Bearer ' . $k['apiKey']];
    $exp = strtotime($rec['end'] ?? '+2 hours') + 3600;
    $r = http('GET', 'https://api.daily.co/v1/rooms/' . $name, $auth);
    if ($r['code'] === 404) $r = http('POST', 'https://api.daily.co/v1/rooms', $auth, ['name' => $name, 'privacy' => 'private', 'properties' => ['exp' => $exp, 'max_participants' => 25, 'enable_screenshare' => true, 'enable_chat' => false, 'enable_knocking' => false, 'enable_recording' => 'cloud', 'enable_transcription_storage' => true, 'eject_at_room_exp' => true, 'lang' => 'en']]);
    if (empty($r['json']['url'])) { error_log('Daily: ' . $r['raw']); fail('The video room could not be opened.', 502); }
    $t = http('POST', 'https://api.daily.co/v1/meeting-tokens', $auth, ['properties' => ['room_name' => $name, 'user_name' => $u['name'], 'user_id' => $u['id'], 'is_owner' => is_staff($u), 'exp' => $exp, 'enable_recording' => is_staff($u) ? 'cloud' : null, 'start_video_off' => false]]);
    return ['url' => $r['json']['url'], 'token' => $t['json']['token'] ?? null];
};

/* ---------- Uploads: images, PDFs and documents up to 8 MB, stored with a random name ---------- */
$A['upload'] = function ($d) {
    $u = need('any'); rate_limit('upload', 60, 3600);
    if (!preg_match('#^data:([a-z0-9.+/-]+);base64,(.+)$#i', (string)($d['data'] ?? ''), $m)) fail('That file could not be read.');
    $ok = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp', 'image/gif' => 'gif', 'application/pdf' => 'pdf', 'video/mp4' => 'mp4', 'video/quicktime' => 'mov', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation' => 'pptx', 'text/plain' => 'txt', 'application/zip' => 'zip'];
    $mime = strtolower($m[1]); if (!isset($ok[$mime])) fail('That type of file cannot be shared here.');
    $bin = base64_decode($m[2], true); if ($bin === false || strlen($bin) > 8 * 1024 * 1024) fail('Files up to 8 MB.');
    $f = finfo_open(FILEINFO_MIME_TYPE); $real = finfo_buffer($f, $bin); if ($real !== $mime && !($mime === 'text/plain' && str_starts_with((string)$real, 'text/'))) fail('That file does not look like a ' . $ok[$mime] . ' file.');
    $dir = dirname(__DIR__) . '/uploads/' . date('Y-m'); if (!is_dir($dir)) mkdir($dir, 0755, true);
    $name = bin2hex(random_bytes(12)) . '.' . $ok[$mime]; file_put_contents($dir . '/' . $name, $bin);
    return ['url' => 'uploads/' . date('Y-m') . '/' . $name];
};

/* ---------- Social posting (Ayrshare) ---------- */
function ayrshare_post(array $p): array {
    $k = keys('ayrshare'); if (empty($k['apiKey'])) fail('Connect Ayrshare in Settings to post automatically.', 503);
    $media = !empty($p['image']) ? [str_starts_with($p['image'], 'http') ? $p['image'] : TB_APP_URL . '/' . ltrim($p['image'], '/')] : [];
    $body = ['post' => $p['text'], 'platforms' => $p['platforms'], 'mediaUrls' => $media];
    if (($p['status'] ?? '') === 'scheduled' && strtotime($p['at']) > time() + 120) $body['scheduleDate'] = gmdate('Y-m-d\TH:i:s\Z', strtotime($p['at']));
    $r = http('POST', 'https://api.ayrshare.com/api/post', ['Authorization: Bearer ' . $k['apiKey']], $body);
    if ($r['code'] >= 300) { error_log('Ayrshare: ' . $r['raw']); fail('The post was not accepted: ' . ($r['json']['message'] ?? 'check the caption and image'), 502); }
    return $r['json'];
}
$A['socialPost'] = function ($d) { need_perm('social'); $p = get('social', (string)($d['id'] ?? '')); if (!$p) fail('Post not found.', 404); $res = ayrshare_post($p); $p['status'] = isset($res['scheduleDate']) ? 'scheduled' : 'posted'; $p['postedAt'] = iso(); $p['remote'] = $res['id'] ?? null; put('social', $p); return ['ok' => true, 'refresh' => true]; };

/* ---------- Inbox replies (Instagram and Facebook via Meta, WhatsApp Cloud API, email) ---------- */
$A['inboxReply'] = function ($d) {
    need_perm('enquiries'); $m = get('inbox', (string)($d['id'] ?? '')); $text = norm($d['text'] ?? ''); if (!$m || !$text) fail('Write a reply first.');
    if (in_array($m['platform'], ['instagram', 'facebook'], true)) {
        $k = keys('meta'); if (empty($k['token'])) fail('Connect Meta in Settings to reply from here.', 503);
        if ($m['kind'] === 'comment') $r = http('POST', 'https://graph.facebook.com/v20.0/' . rawurlencode($m['remoteId']) . '/' . ($m['platform'] === 'instagram' ? 'replies' : 'comments'), [], ['message' => $text, 'access_token' => $k['token']], true);
        else $r = http('POST', 'https://graph.facebook.com/v20.0/me/messages', [], ['recipient' => json_encode(['id' => $m['senderId']]), 'message' => json_encode(['text' => $text]), 'messaging_type' => 'RESPONSE', 'access_token' => $k['token']], true);
    } elseif ($m['platform'] === 'whatsapp') {
        $k = keys('whatsapp'); if (empty($k['token'])) fail('Connect WhatsApp Business in Settings to reply from here.', 503);
        $r = http('POST', 'https://graph.facebook.com/v20.0/' . rawurlencode($k['phoneId']) . '/messages', ['Authorization: Bearer ' . $k['token']], ['messaging_product' => 'whatsapp', 'to' => $m['senderId'], 'type' => 'text', 'text' => ['body' => $text]]);
    } elseif ($m['platform'] === 'email' && !empty($m['email'])) { $r = ['code' => send_mail($m['email'], 'Re: your message to TutorBook', $text) ? 200 : 500, 'raw' => '']; }
    else fail('Reply to this one in its own app.');
    if ($r['code'] >= 300) { error_log('Inbox reply: ' . $r['raw']); fail('The reply was not sent. Messenger only allows replies within 7 days of the last message.', 502); }
    $m['thread'][] = ['who' => 'us', 'text' => $text, 'at' => iso()]; $m['status'] = 'done'; put('inbox', $m);
    return ['ok' => true, 'refresh' => true];
};

/* ---------- Reviews (Google Business Profile and Trustpilot). Only real reviews, copied as they are. ---------- */
function google_token(): ?string {
    $k = keys('google'); if (empty($k['oauth']) || empty($k['clientId'])) return null;
    $r = http('POST', 'https://oauth2.googleapis.com/token', [], ['client_id' => $k['clientId'], 'client_secret' => $k['clientSecret'] ?? '', 'refresh_token' => $k['oauth'], 'grant_type' => 'refresh_token'], true);
    return $r['json']['access_token'] ?? null;
}
function sync_reviews(): int {
    $added = 0;
    if ($tok = google_token()) {
        $k = keys('google');
        $r = http('GET', 'https://mybusiness.googleapis.com/v4/' . $k['locationId'] . '/reviews?pageSize=50', ['Authorization: Bearer ' . $tok]);
        if (isset($r['json']['averageRating'])) { $st = settings(); $st['googleRating'] = ['rating' => round((float)$r['json']['averageRating'], 1), 'count' => (int)($r['json']['totalReviewCount'] ?? 0), 'at' => iso()]; put('settings', $st); }
        foreach (($r['json']['reviews'] ?? []) as $g) {
            $id = 'g_' . substr(hash('sha1', $g['name']), 0, 16); if (get('reviews', $id)) continue;
            $stars = ['ONE' => 1, 'TWO' => 2, 'THREE' => 3, 'FOUR' => 4, 'FIVE' => 5][$g['starRating'] ?? ''] ?? 0;
            put('reviews', ['id' => $id, 'source' => 'google', 'remote' => $g['name'], 'author' => $g['reviewer']['displayName'] ?? 'Google user', 'rating' => $stars, 'text' => $g['comment'] ?? '', 'at' => $g['createTime'] ?? iso(), 'reply' => $g['reviewReply']['comment'] ?? null]); $added++;
        }
    }
    $t = keys('trustpilot');
    if (!empty($t['apiKey']) && !empty($t['businessUnitId'])) {
        $r = http('GET', 'https://api.trustpilot.com/v1/business-units/' . rawurlencode($t['businessUnitId']) . '/reviews?perPage=50&apikey=' . rawurlencode($t['apiKey']));
        foreach (($r['json']['reviews'] ?? []) as $p) {
            $id = 't_' . preg_replace('/\W/', '', $p['id']); if (get('reviews', $id)) continue;
            put('reviews', ['id' => $id, 'source' => 'trustpilot', 'remote' => $p['id'], 'author' => $p['consumer']['displayName'] ?? 'Trustpilot user', 'rating' => (int)($p['stars'] ?? 0), 'text' => trim(($p['title'] ?? '') . "\n" . ($p['text'] ?? '')), 'at' => $p['createdAt'] ?? iso(), 'url' => 'https://uk.trustpilot.com/reviews/' . $p['id']]); $added++;
        }
    }
    if ($added) notify_role('admin', "$added new review" . ($added > 1 ? 's' : ''), '#/admin/reviews');
    return $added;
}
$A['syncReviews'] = function ($d) { need_perm('reviews'); $n = sync_reviews(); return ['added' => $n, 'refresh' => true]; };
$A['reviewRequest'] = function ($d) { need_perm('reviews'); $f = get('families', (string)($d['familyId'] ?? '')); if (!$f) fail('Family not found.', 404); $f['reviewAskedAt'] = iso(); $f['reviewAskedVia'] = norm($d['via'] ?? ''); put('families', $f); return ['ok' => true, 'refresh' => true]; };

/* ---------- Keys: kept in the private database, never sent back to the browser ---------- */
$A['saveKeys'] = function ($d) {
    $u = need('manager'); if ($u['role'] !== 'owner') fail('Only the owner can change keys.', 403);
    $svc = preg_replace('/[^a-z]/', '', (string)($d['service'] ?? '')); $all = kv_get('keys', []);
    if ($d['values'] === null) unset($all[$svc]); else $all[$svc] = array_merge($all[$svc] ?? [], array_filter(array_map('norm', (array)$d['values']), fn($v) => $v !== ''));
    kv_set('keys', $all);
    return ['ok' => true];
};

require __DIR__ . '/shop.php';

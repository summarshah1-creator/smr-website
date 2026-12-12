<?php
/* SMR Toolkit → Send for signature: API. Owner actions (es_*) need the toolkit login + CSRF; signer actions (sv_*) need
   the signer's private token (k). PDFs travel as the raw request body (Content-Type: application/pdf). See demo-lib/esign.php. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
require dirname(__DIR__) . '/demo-lib/esign.php';
security_headers(false);

$a = (string) ($_GET['a'] ?? '');
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
$isPdf = stripos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/pdf') === 0;
$raw = $post ? (string) file_get_contents('php://input') : '';
$in = $post && !$isPdf ? (json_decode($raw, true) ?: []) : [];
$ipk = hash('sha256', client_ip() . 'es');
function owner(): array {
    $me = tk_session();
    if (!$me) json_out(['error' => 'Please log in again.', 'login' => true], 401);
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && (!same_origin() || !hash_equals((string) $me['csrf'], (string) ($_SERVER['HTTP_X_CSRF'] ?? '')))) json_out(['error' => 'Please refresh the page and try again.'], 403);
    return $me;
}
function mydoc(array $me, int $id): array { $d = es_doc($id, (int) $me['id']); if (!$d) json_out(['error' => 'That document isn\'t in your account.'], 404); return $d; }
function pdf_ok(string $b): bool { return strlen($b) > 64 && substr($b, 0, 5) === '%PDF-' && strpos(substr($b, -2048), '%%EOF') !== false; }
function send_pdf(string $file, string $name, bool $dl): void {
    if (!is_file($file)) json_out(['error' => 'File not found.'], 404);
    header('Content-Type: application/pdf');
    header('Content-Length: ' . filesize($file));
    header('Cache-Control: private, no-store');
    header('X-Content-Type-Options: nosniff');
    $n = preg_replace('/[^A-Za-z0-9 ._()-]/', '', $name) ?: 'document.pdf';
    header('Content-Disposition: ' . ($dl ? 'attachment' : 'inline') . '; filename="' . $n . '"');
    readfile($file); exit;
}
function signer(string $k): array {
    $p = es_by_token($k);
    if (!$p) json_out(['error' => 'This signing link isn\'t right. Check you opened the whole link from your email or message.', 'gone' => true], 404);
    $d = es_doc((int) $p['doc_id']);
    if (!$d) json_out(['error' => 'This document has been deleted by the sender.', 'gone' => true], 404);
    return [$d, $p];
}
function signer_view(array $d, array $p): array {
    $all = es_people((int) $d['id']); $o = es_owner_name((int) $d['uid']);
    $fields = json_decode($d['fields'], true) ?: [];
    $vals = [];
    foreach ($all as $q) { if ($q['status'] === 'signed') { foreach (json_decode($q['vals'], true) ?: [] as $k => $v) $vals[$k] = $v; } }
    return ['title' => $d['title'], 'msg' => $d['msg'], 'from' => $o['from'], 'fromName' => $o['name'], 'fromEmail' => $o['email'], 'pages' => (int) $d['pages'],
        'status' => $d['status'], 'me' => ['idx' => (int) $p['idx'], 'name' => $p['name'], 'email' => $p['email'], 'status' => $p['status'], 'verified' => (int) $p['verified_at'] > 0, 'signed' => (int) $p['signed_at']],
        'needCode' => (int) $d['code'] && $p['email'] !== '' && es_mail_on() && !(int) $p['verified_at'],
        'maskEmail' => $p['email'] !== '' ? preg_replace('/^(.).*?(@.*)$/', '$1•••$2', $p['email']) : '',
        'canSign' => $d['status'] === 'out' && in_array($p['status'], ['sent', 'viewed'], true) && es_can_sign($d, $p, $all) && (int) $d['expires'] > now(),
        'expired' => $d['status'] === 'out' && (int) $d['expires'] <= now(), 'voidWhy' => $d['void_why'], 'signedCopy' => $d['hash_final'] !== '',
        'people' => array_map(function ($q) { return ['idx' => (int) $q['idx'], 'name' => $q['name'], 'status' => $q['status']]; }, $all),
        'fields' => $fields, 'vals' => $vals, 'expires' => (int) $d['expires']];
}

if ($a !== 'file' && $a !== 'sv_pdf' && $a !== 'sv_file') { try { es_sweep(); } catch (Throwable $e) {} }

switch ($a) {
/* ================= owner ================= */
case 'es_list':
    $me = owner();
    $st = es_db()->prepare('SELECT * FROM tk_es_docs WHERE uid = ? ORDER BY id DESC LIMIT 200'); $st->execute([(int) $me['id']]);
    json_out(['docs' => array_map(function ($d) { return es_owner_row($d); }, $st->fetchAll()), 'used' => es_used((int) $me['id']), 'limit' => ES_MONTHLY, 'mail' => es_mail_on(),
        'me' => ['name' => $me['name'], 'email' => $me['email']]]);

case 'es_new':   // raw PDF body; ?name=&pages=
    $me = owner();
    if (!$post || !$isPdf) json_out(['error' => 'Choose a PDF file.'], 400);
    if (too_many('es-new:' . $me['id'], 40, 86400)) json_out(['error' => 'That\'s a lot of uploads today. Try again tomorrow.'], 429);
    if (strlen($raw) > ES_MAX_BYTES) json_out(['error' => 'That PDF is over 10 MB. Try a smaller copy (most phones can "Reduce file size" when sharing).'], 400);
    if (!pdf_ok($raw)) json_out(['error' => 'That file doesn\'t look like a complete PDF.'], 400);
    $pages = max(1, (int) ($_GET['pages'] ?? 1));
    if ($pages > ES_MAX_PAGES) json_out(['error' => 'That PDF has more than ' . ES_MAX_PAGES . ' pages. Send just the pages that need signing.'], 400);
    note_fail('es-new:' . $me['id']);
    $fname = mb_substr(preg_replace('/[^\p{L}\p{N} ._()-]/u', '', (string) ($_GET['name'] ?? 'document.pdf')), 0, 120) ?: 'document.pdf';
    $title = mb_substr(trim(preg_replace('/\.pdf$/i', '', $fname)), 0, 120);
    $pdo = es_db();
    $pdo->prepare('INSERT INTO tk_es_docs (uid, title, fname, pages, bytes, hash_orig, created, updated) VALUES (?,?,?,?,?,?,?,?)')
        ->execute([(int) $me['id'], $title, $fname, $pages, strlen($raw), hash('sha256', $raw), now(), now()]);
    $id = (int) $pdo->lastInsertId();
    file_put_contents(es_dir($id) . '/orig.pdf', $raw);
    es_ev($id, $me['name'], 'created', $fname . ', ' . $pages . ' page' . ($pages === 1 ? '' : 's'));
    tk_ev((int) $me['id'], 'esign_new');
    json_out(['doc' => es_owner_row(es_doc($id), true)]);

case 'es_get':
    $me = owner(); $d = mydoc($me, (int) ($_GET['id'] ?? 0));
    json_out(['doc' => es_owner_row($d, true), 'mail' => es_mail_on()]);

case 'es_save':   // draft only: title, message, order, code, people, fields
    $me = owner(); $d = mydoc($me, (int) ($in['id'] ?? 0));
    if ($d['status'] !== 'draft') json_out(['error' => 'This one has already been sent, so it can\'t be changed. Cancel it and send a new one instead.'], 400);
    $people = [];
    foreach (array_slice(is_array($in['people'] ?? null) ? $in['people'] : [], 0, ES_MAX_PEOPLE) as $q) {
        $name = mb_substr(trim((string) ($q['name'] ?? '')), 0, 80); $email = strtolower(mb_substr(trim((string) ($q['email'] ?? '')), 0, 120)); $phone = mb_substr(preg_replace('/[^\d+ ]/', '', (string) ($q['phone'] ?? '')), 0, 20);
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $email = '';
        $people[] = ['name' => $name, 'email' => $email, 'phone' => $phone];
    }
    $pdo = es_db();
    $pdo->prepare('DELETE FROM tk_es_people WHERE doc_id = ?')->execute([(int) $d['id']]);
    foreach ($people as $i => $q) $pdo->prepare('INSERT INTO tk_es_people (doc_id, idx, name, email, phone) VALUES (?,?,?,?,?)')->execute([(int) $d['id'], $i, $q['name'], $q['email'], $q['phone']]);
    $fields = es_fields_clean($in['fields'] ?? [], count($people), (int) $d['pages']);
    $pdo->prepare('UPDATE tk_es_docs SET title = ?, msg = ?, ordered = ?, code = ?, fields = ?, updated = ? WHERE id = ?')
        ->execute([mb_substr(trim((string) ($in['title'] ?? $d['title'])), 0, 120) ?: $d['title'], mb_substr(trim((string) ($in['msg'] ?? '')), 0, 600), !empty($in['ordered']) ? 1 : 0, isset($in['code']) && !$in['code'] ? 0 : 1, json_encode($fields), now(), (int) $d['id']]);
    json_out(['doc' => es_owner_row(es_doc((int) $d['id']), true)]);

case 'es_send':
    $me = owner(); $d = mydoc($me, (int) ($in['id'] ?? 0));
    if ($d['status'] !== 'draft') json_out(['error' => 'This one has already been sent.'], 400);
    if (es_used((int) $me['id']) >= ES_MONTHLY) json_out(['error' => 'You\'ve sent ' . ES_MONTHLY . ' documents this month, the free limit. It resets on the 1st. Need more? Ask us in the chat.'], 400);
    $people = es_people((int) $d['id']); $fields = json_decode($d['fields'], true) ?: [];
    if (!$people) json_out(['error' => 'Add at least one person to sign.'], 400);
    foreach ($people as $p) {
        if ($p['name'] === '') json_out(['error' => 'Add a name for every signer.'], 400);
        $has = array_filter($fields, function ($f) use ($p) { return (int) $f['who'] === (int) $p['idx'] && $f['t'] === 'sig'; });
        if (!$has) json_out(['error' => $p['name'] . ' has no signature box yet. Add one on the document.'], 400);
    }
    $pdo = es_db();
    $exp = now() + ES_LINK_DAYS * 86400;
    foreach ($people as $p) $pdo->prepare('UPDATE tk_es_people SET token = ?, status = ? WHERE id = ?')->execute([rand_token(24), (int) $d['ordered'] && (int) $p['idx'] > 0 ? 'waiting' : 'sent', (int) $p['id']]);
    $pdo->prepare("UPDATE tk_es_docs SET status = 'out', sent_at = ?, expires = ?, updated = ? WHERE id = ?")->execute([now(), $exp, now(), (int) $d['id']]);
    es_ev((int) $d['id'], $me['name'], 'sent', count($people) . ' signer' . (count($people) === 1 ? '' : 's') . ((int) $d['ordered'] ? ', one after another' : ''));
    tk_ev((int) $me['id'], 'esign_send', (string) count($people));
    $d = es_doc((int) $d['id']);
    $mailed = 0;
    foreach (es_people((int) $d['id']) as $p) { if ($p['status'] === 'sent' && $p['email'] !== '' && !empty($in['email'])) $mailed += es_invite($d, $p) ? 1 : 0; }
    json_out(['doc' => es_owner_row($d, true), 'mailed' => $mailed]);

case 'es_remind':
    $me = owner(); $d = mydoc($me, (int) ($in['id'] ?? 0));
    if ($d['status'] !== 'out') json_out(['error' => 'Only documents still waiting for signatures can have reminders.'], 400);
    $st = es_db()->prepare('SELECT * FROM tk_es_people WHERE id = ? AND doc_id = ?'); $st->execute([(int) ($in['pid'] ?? 0), (int) $d['id']]); $p = $st->fetch();
    if (!$p || !in_array($p['status'], ['sent', 'viewed'], true)) json_out(['error' => 'They can\'t sign yet, or already have.'], 400);
    if ((int) $p['reminded_at'] > now() - 3600) json_out(['error' => 'You sent them a reminder less than an hour ago.'], 400);
    if ($p['email'] === '') json_out(['error' => 'There\'s no email for them. Send the link on WhatsApp instead.'], 400);
    $ok = es_invite($d, $p, true);
    json_out($ok ? ['doc' => es_owner_row(es_doc((int) $d['id']), true)] : ['error' => 'The email couldn\'t be sent. Copy their link and send it on WhatsApp instead.']);

case 'es_mailone':   // email the link to one signer (e.g. after "don't email" or a failed send)
    $me = owner(); $d = mydoc($me, (int) ($in['id'] ?? 0));
    $st = es_db()->prepare('SELECT * FROM tk_es_people WHERE id = ? AND doc_id = ?'); $st->execute([(int) ($in['pid'] ?? 0), (int) $d['id']]); $p = $st->fetch();
    if (!$p || $d['status'] !== 'out' || !in_array($p['status'], ['sent', 'viewed'], true)) json_out(['error' => 'They can\'t sign right now.'], 400);
    $ok = es_invite($d, $p);
    json_out($ok ? ['doc' => es_owner_row(es_doc((int) $d['id']), true)] : ['error' => 'The email couldn\'t be sent. Copy their link and send it on WhatsApp instead.']);

case 'es_void':
    $me = owner(); $d = mydoc($me, (int) ($in['id'] ?? 0));
    if ($d['status'] !== 'out') json_out(['error' => 'Only documents still waiting for signatures can be cancelled.'], 400);
    $why = mb_substr(trim((string) ($in['why'] ?? '')), 0, 200);
    es_db()->prepare("UPDATE tk_es_docs SET status = 'void', void_why = ?, updated = ? WHERE id = ?")->execute([$why, now(), (int) $d['id']]);
    es_ev((int) $d['id'], $me['name'], 'void', $why);
    json_out(['doc' => es_owner_row(es_doc((int) $d['id']), true)]);

case 'es_dup':   // "Use again": a new draft from a cancelled/declined/finished one (same PDF, people, fields)
    $me = owner(); $d = mydoc($me, (int) ($in['id'] ?? 0));
    $pdo = es_db();
    $pdo->prepare('INSERT INTO tk_es_docs (uid, title, msg, fname, pages, bytes, hash_orig, ordered, code, fields, created, updated) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([(int) $me['id'], $d['title'], $d['msg'], $d['fname'], (int) $d['pages'], (int) $d['bytes'], $d['hash_orig'], (int) $d['ordered'], (int) $d['code'], $d['fields'], now(), now()]);
    $nid = (int) $pdo->lastInsertId();
    copy(es_dir((int) $d['id']) . '/orig.pdf', es_dir($nid) . '/orig.pdf');
    foreach (es_people((int) $d['id']) as $p) $pdo->prepare('INSERT INTO tk_es_people (doc_id, idx, name, email, phone) VALUES (?,?,?,?,?)')->execute([$nid, (int) $p['idx'], $p['name'], $p['email'], $p['phone']]);
    es_ev($nid, $me['name'], 'created', 'Copied from an earlier send');
    json_out(['doc' => es_owner_row(es_doc($nid), true)]);

case 'es_del':
    $me = owner(); $d = mydoc($me, (int) ($in['id'] ?? 0));
    es_delete((int) $d['id']);
    json_out(['ok' => true]);

case 'file':   // owner: ?id=&f=orig|signed[&dl=1]
    $me = owner(); $d = mydoc($me, (int) ($_GET['id'] ?? 0));
    $f = ($_GET['f'] ?? '') === 'signed' ? 'signed' : 'orig';
    send_pdf(es_dir((int) $d['id']) . '/' . $f . '.pdf', ($d['title'] ?: 'document') . ($f === 'signed' ? ' (signed)' : '') . '.pdf', !empty($_GET['dl']));

case 'es_pieces':   // owner's browser makes the signed copy if the last signer's browser didn't
    $me = owner(); $d = mydoc($me, (int) ($_GET['id'] ?? 0));
    if ($d['status'] !== 'done') json_out(['error' => 'Not everyone has signed yet.'], 400);
    json_out(['pieces' => es_pieces($d)]);

case 'es_final':
    $me = owner(); $d = mydoc($me, (int) ($_GET['id'] ?? 0));
    $k = '';
    goto final_store;

/* ================= signer (private link) ================= */
case 'sv_get':
    [$d, $p] = signer((string) ($_GET['k'] ?? ''));
    if ($d['status'] === 'out' && $p['status'] === 'sent') {
        es_db()->prepare("UPDATE tk_es_people SET status = 'viewed', viewed_at = ? WHERE id = ?")->execute([now(), (int) $p['id']]);
        es_ev((int) $d['id'], $p['name'], 'opened'); $p['status'] = 'viewed'; $p['viewed_at'] = now();
    } elseif ($d['status'] === 'out' && $p['status'] === 'viewed' && (int) $p['viewed_at'] < now() - 1800) {
        es_db()->prepare('UPDATE tk_es_people SET viewed_at = ? WHERE id = ?')->execute([now(), (int) $p['id']]);
        es_ev((int) $d['id'], $p['name'], 'opened', 'Opened again');
    }
    json_out(signer_view($d, $p));

case 'sv_pdf':
    [$d, $p] = signer((string) ($_GET['k'] ?? ''));
    if ($d['status'] === 'void' || $d['status'] === 'draft') json_out(['error' => 'This document isn\'t available.'], 410);
    send_pdf(es_dir((int) $d['id']) . '/orig.pdf', 'document.pdf', false);

case 'sv_file':   // the signed copy, once everyone has signed
    [$d, $p] = signer((string) ($_GET['k'] ?? ''));
    if ($d['status'] !== 'done' || $d['hash_final'] === '') json_out(['error' => 'The signed copy isn\'t ready yet.'], 404);
    send_pdf(es_dir((int) $d['id']) . '/signed.pdf', ($d['title'] ?: 'document') . ' (signed).pdf', !empty($_GET['dl']));

case 'sv_code':
    if (!$post || !same_origin()) json_out(['error' => 'Bad request.'], 400);
    [$d, $p] = signer((string) ($in['k'] ?? ''));
    if ($d['status'] !== 'out' || $p['email'] === '') json_out(['error' => 'This document can\'t be signed right now.'], 400);
    if (too_many('es-code:' . $p['id'], 5, 3600) || too_many('es-code:' . $ipk, 15, 3600)) json_out(['error' => 'Too many codes sent. Wait an hour and try again.'], 429);
    note_fail('es-code:' . $p['id']); note_fail('es-code:' . $ipk);
    $code = (string) random_int(100000, 999999);
    es_db()->prepare('UPDATE tk_es_people SET code_hash = ?, code_exp = ?, code_tries = 0 WHERE id = ?')->execute([password_hash($code, PASSWORD_DEFAULT), now() + 900, (int) $p['id']]);
    $ok = es_mail($p['email'], 'Your signing code: ' . $code, 'Hi ' . $p['name'] . ",\n\nYour code to sign \"" . $d['title'] . "\" is:\n\n" . $code . "\n\nIt works for 15 minutes. If you didn't ask for it, you can ignore this email.\n\nSMR Toolkit");
    if (!$ok) json_out(['error' => 'We couldn\'t send the code just now. Please try again in a minute.'], 502);
    es_ev((int) $d['id'], $p['name'], 'code', 'to ' . preg_replace('/^(.).*?(@.*)$/', '$1•••$2', $p['email']));
    json_out(['ok' => true]);

case 'sv_verify':
    if (!$post || !same_origin()) json_out(['error' => 'Bad request.'], 400);
    [$d, $p] = signer((string) ($in['k'] ?? ''));
    if ((int) $p['code_tries'] >= 6) json_out(['error' => 'Too many wrong codes. Ask for a new one.'], 429);
    $c = preg_replace('/\D/', '', (string) ($in['code'] ?? ''));
    if ((int) $p['code_exp'] < now() || !password_verify($c, (string) $p['code_hash'])) {
        es_db()->prepare('UPDATE tk_es_people SET code_tries = code_tries + 1 WHERE id = ?')->execute([(int) $p['id']]);
        json_out(['error' => (int) $p['code_exp'] < now() ? 'That code has run out. Ask for a new one.' : 'That code isn\'t right. Check the latest email.'], 400);
    }
    es_db()->prepare("UPDATE tk_es_people SET verified_at = ?, code_hash = '' WHERE id = ?")->execute([now(), (int) $p['id']]);
    es_ev((int) $d['id'], $p['name'], 'verified', preg_replace('/^(.).*?(@.*)$/', '$1•••$2', $p['email']));
    $p['verified_at'] = now();
    json_out(signer_view($d, $p));

case 'sv_sign':
    if (!$post || !same_origin()) json_out(['error' => 'Bad request.'], 400);
    [$d, $p] = signer((string) ($in['k'] ?? ''));
    $all = es_people((int) $d['id']);
    if ($d['status'] !== 'out' || !in_array($p['status'], ['sent', 'viewed'], true) || !es_can_sign($d, $p, $all)) json_out(['error' => 'This document can\'t be signed right now.'], 400);
    if ((int) $d['expires'] <= now()) json_out(['error' => 'This link has run out. Ask the sender to send it again.'], 400);
    if ((int) $d['code'] && $p['email'] !== '' && es_mail_on() && !(int) $p['verified_at']) json_out(['error' => 'Please confirm the code we emailed you first.', 'needCode' => true], 400);
    if (empty($in['consent'])) json_out(['error' => 'Please tick to agree to sign electronically.'], 400);
    $vals = is_array($in['vals'] ?? null) ? $in['vals'] : [];
    $clean = [];
    foreach (json_decode($d['fields'], true) ?: [] as $f) {
        if ((int) $f['who'] !== (int) $p['idx']) continue;
        $v = $vals[$f['id']] ?? null;
        if ($f['t'] === 'sig' || $f['t'] === 'init') {
            $v = is_string($v) ? $v : '';
            if (!preg_match('#^data:image/png;base64,[A-Za-z0-9+/=]+$#', $v) || strlen($v) > 400000) json_out(['error' => 'Please add your ' . ($f['t'] === 'sig' ? 'signature' : 'initials') . ' in every box marked for you.'], 400);
            $png = base64_decode(substr($v, 22), true);
            if ($png === false || substr($png, 0, 8) !== "\x89PNG\r\n\x1a\n") json_out(['error' => 'That signature picture couldn\'t be read. Try again.'], 400);
        } elseif ($f['t'] === 'check') { $v = !empty($v) ? 1 : 0; if ($f['req'] && !$v) json_out(['error' => 'Please tick every box that must be ticked.'], 400); }
        elseif ($f['t'] === 'date') { $v = date('d/m/Y'); }
        else { $v = mb_substr(trim((string) $v), 0, $f['t'] === 'name' ? 80 : 300); if ($v === '' && ($f['req'] || $f['t'] === 'name')) json_out(['error' => 'Please fill in every box marked for you.'], 400); }
        $clean[$f['id']] = $v;
    }
    $pdo = es_db();
    $pdo->prepare("UPDATE tk_es_people SET status = 'signed', signed_at = ?, consent_at = ?, ip = ?, ua = ?, vals = ? WHERE id = ?")
        ->execute([now(), now(), client_ip(), es_ua(), json_encode($clean), (int) $p['id']]);
    es_ev((int) $d['id'], $p['name'], 'consent');
    es_ev((int) $d['id'], $p['name'], 'signed');
    $left = 0; foreach (es_people((int) $d['id']) as $q) if ($q['status'] !== 'signed') $left++;
    if ($left === 0) {
        $pdo->prepare("UPDATE tk_es_docs SET status = 'done', done_at = ?, updated = ? WHERE id = ?")->execute([now(), now(), (int) $d['id']]);
        es_ev((int) $d['id'], 'SMR Toolkit', 'completed');
        tk_ev((int) $d['uid'], 'esign_done');
    } else {
        es_next_up($d);
        es_owner_note($d, $p['name'] . ' signed: ' . $d['title'], $p['name'] . ' has signed "' . $d['title'] . '". ' . $left . ' still to sign.');
    }
    $d = es_doc((int) $d['id']); $p = es_by_token((string) $in['k']);
    json_out(signer_view($d, $p) + ($left === 0 ? ['pieces' => es_pieces($d)] : []));

case 'sv_decline':
    if (!$post || !same_origin()) json_out(['error' => 'Bad request.'], 400);
    [$d, $p] = signer((string) ($in['k'] ?? ''));
    if ($d['status'] !== 'out' || !in_array($p['status'], ['sent', 'viewed'], true)) json_out(['error' => 'This document can\'t be changed now.'], 400);
    $why = mb_substr(trim((string) ($in['why'] ?? '')), 0, 300);
    $pdo = es_db();
    $pdo->prepare("UPDATE tk_es_people SET status = 'declined', decline_why = ?, ip = ?, ua = ? WHERE id = ?")->execute([$why, client_ip(), es_ua(), (int) $p['id']]);
    $pdo->prepare("UPDATE tk_es_docs SET status = 'declined', updated = ? WHERE id = ?")->execute([now(), (int) $d['id']]);
    es_ev((int) $d['id'], $p['name'], 'declined', $why);
    es_owner_note($d, $p['name'] . ' declined to sign: ' . $d['title'], $p['name'] . ' declined to sign "' . $d['title'] . '".' . ($why !== '' ? "\n\nTheir reason: \"" . $why . '"' : '') . "\n\nYou can fix it and send it again with \"Use again\".");
    json_out(signer_view(es_doc((int) $d['id']), es_by_token((string) $in['k'])));

case 'sv_final':   // raw PDF body; ?k=  (the completing signer's browser stamps the signed copy)
    [$d, $p] = signer((string) ($_GET['k'] ?? ''));
    $k = (string) $_GET['k'];
    final_store:
    if (!$post || !$isPdf || !same_origin()) json_out(['error' => 'Bad request.'], 400);
    if ($d['status'] !== 'done') json_out(['error' => 'Not everyone has signed yet.'], 400);
    if ($d['hash_final'] !== '') json_out(['ok' => true, 'already' => true, 'hash' => $d['hash_final']]);
    if (strlen($raw) > ES_MAX_BYTES * 3 || !pdf_ok($raw)) json_out(['error' => 'The signed copy didn\'t come through. Try again.'], 400);
    $hash = hash('sha256', $raw);
    $pdo = es_db();
    $upd = $pdo->prepare("UPDATE tk_es_docs SET hash_final = ?, updated = ? WHERE id = ? AND hash_final = ''"); $upd->execute([$hash, now(), (int) $d['id']]);
    if ($upd->rowCount() < 1) json_out(['ok' => true, 'already' => true]);
    file_put_contents(es_dir((int) $d['id']) . '/signed.pdf', $raw);
    es_ev((int) $d['id'], 'SMR Toolkit', 'sealed', 'SHA-256 ' . $hash);
    $d = es_doc((int) $d['id']);
    json_out_then(['ok' => true, 'hash' => $hash], function () use ($d) { es_done_mail($d); es_ev((int) $d['id'], 'SMR Toolkit', 'mailed_done'); });
}
json_out(['error' => 'Unknown action.'], 404);

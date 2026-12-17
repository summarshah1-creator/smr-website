<?php
/* Stripe webhook: marks invoices, shop orders and gift vouchers as paid. Add this URL in Stripe > Developers > Webhooks
   for the event checkout.session.completed, then paste the signing secret into Admin > Settings > Card payments. */
declare(strict_types=1);
define('TB_API', true);
require __DIR__ . '/bootstrap.php';
require __DIR__ . '/actions.php';

$payload = file_get_contents('php://input') ?: '';
$sig = $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '';
$secret = keys('stripe')['webhook'] ?? '';
$parts = []; foreach (explode(',', $sig) as $p) { [$k, $v] = array_pad(explode('=', $p, 2), 2, ''); $parts[$k][] = $v; }
$t = (int)($parts['t'][0] ?? 0);
$ok = $secret && $t && abs(time() - $t) < 300 && in_array(hash_hmac('sha256', $t . '.' . $payload, $secret), $parts['v1'] ?? [], true);
if (!$ok) { http_response_code(400); exit('bad signature'); }
$ev = json_decode($payload, true);
if (($ev['type'] ?? '') === 'checkout.session.completed') {
    $m = $ev['data']['object']['metadata'] ?? []; $id = (string)($m['id'] ?? '');
    if (($m['kind'] ?? '') === 'invoice' && ($i = get('invoices', $id))) { $i['status'] = 'paid'; $i['paidAt'] = iso(); $i['method'] = 'card'; put('invoices', $i); notify_role('admin', 'Invoice ' . $i['number'] . ' paid by card', '#/admin/billing'); }
    if (($m['kind'] ?? '') === 'order' && ($o = get('orders', $id))) { $o['status'] = 'paid'; put('orders', $o); if (!empty($o['voucherId']) && ($v = get('vouchers', $o['voucherId']))) { $v['used'] = true; put('vouchers', $v); } $links = []; foreach ($o['lines'] as $l) { $p = get('products', $l['id']); if (!empty($p['file'])) $links[] = $p['name'] . ': ' . TB_APP_URL . '/' . $p['file']; } send_mail($o['email'], 'Your TutorBook order', "Thank you for your order.\n\n" . implode("\n", $links)); notify_role('admin', 'Shop order paid: ' . money_fmt((int)$o['total']), '#/admin/shop'); }
    if (($m['kind'] ?? '') === 'voucher' && ($v = get('vouchers', $id))) { $v['used'] = false; unset($v['pending']); put('vouchers', $v); if (!empty($v['email'])) send_mail($v['email'], 'Your TutorBook gift voucher', "Here is your gift voucher code: {$v['code']}\nValue: " . money_fmt((int)$v['value']) . "\nUse it when booking or in the shop."); }
}
http_response_code(200); echo 'ok';

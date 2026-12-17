<?php
/* Stripe webhook: marks invoices, shop orders, bookings and gift vouchers as paid. Add this URL in Stripe > Developers > Webhooks
   for the events checkout.session.completed, checkout.session.async_payment_succeeded and checkout.session.async_payment_failed,
   then paste the signing secret into Admin > Settings > Card payments. Bacs Direct Debit and some other methods clear later:
   the order shows "Payment processing" until the async event arrives. */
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
$type = (string)($ev['type'] ?? '');
$obj = $ev['data']['object'] ?? [];
$m = $obj['metadata'] ?? []; $id = (string)($m['id'] ?? '');
if (($m['kind'] ?? '') === 'order' && in_array($type, ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed'], true)) {
    try { shop_apply_session($obj, $type); } catch (Throwable $e) { error_log('Stripe webhook order ' . $id . ': ' . $e->getMessage()); http_response_code(500); exit('retry'); }
}
if ($type === 'checkout.session.completed') {
    if (($m['kind'] ?? '') === 'invoice' && ($i = get('invoices', $id))) { $i['status'] = 'paid'; $i['paidAt'] = iso(); $i['method'] = 'card'; put('invoices', $i); notify_role('admin', 'Invoice ' . $i['number'] . ' paid by card', '#/admin/billing'); }
    if (($m['kind'] ?? '') === 'voucher' && ($v = get('vouchers', $id))) { $v['used'] = false; unset($v['pending']); put('vouchers', $v); if (!empty($v['email'])) send_mail($v['email'], 'Your TutorBook gift voucher', "Here is your gift voucher code: {$v['code']}\nValue: " . money_fmt((int)$v['value']) . "\nUse it when booking or in the shop."); }
}
http_response_code(200); echo 'ok';

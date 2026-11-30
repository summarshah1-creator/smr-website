<?php
/* Live shop settings for the page (markup, checkout on/off, cut-off buffer, delivery rules), laid over shop/config.js.
   No secrets and no discount codes are ever sent: codes are checked by api.php?a=discount. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/shop.php';
header('Content-Type: application/javascript; charset=utf-8'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
echo 'window.SHOP_CONFIG=Object.assign(window.SHOP_CONFIG||{},' . json_encode(shop_cfg_public(), JSON_UNESCAPED_SLASHES) . ");\n";

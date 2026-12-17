<?php
/* Copied to config.php on first run. Edit config.php on the server, not this file. */

// Folder for the database, sessions, logs and private uploads. Must be OUTSIDE the web root.
// If the site lives in ~/public_html, this resolves to ~/tutorbook_private
define('TB_PRIVATE_DIR', dirname(__DIR__, 2) . '/tutorbook_private');

// First owner account on a clean install. Change the password straight after the first sign-in.
define('TB_OWNER_NAME', 'Saif Ali');
define('TB_OWNER_EMAIL', 'info@tutorbooklearning.com');
define('TB_OWNER_PASSWORD', 'change-me-now');
define('TB_OWNER_PIN', '2468');

// true: install with the sample families, classes and invoices from api/seed-demo.json (for a demo site).
// false: a clean install with just the owner account (for the real centre).
define('TB_SEED_DEMO', false);

define('TB_TIMEZONE', 'Europe/London');
define('TB_MAIL_FROM', 'info@tutorbooklearning.com');

// Public address of the site, used in emails, Stripe return links and webhooks. No trailing slash.
define('TB_APP_URL', (isset($_SERVER['HTTP_HOST']) ? ((!empty($_SERVER['HTTPS']) ? 'https://' : 'http://') . $_SERVER['HTTP_HOST'] . rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/')) : 'https://tutorbooklearning.com'));

// Secret used to check that cron.php is called by your server's scheduler. Set any long random string.
define('TB_CRON_KEY', '');
// Token you choose and also enter in the Meta developer dashboard when you add the webhook.
define('TB_META_VERIFY', '');

// Live chat AI (optional). Anthropic API key from platform.claude.com. You can also paste it in Admin > Live chat instead.
// define('TB_AI_KEY', 'sk-ant-...');
// define('TB_AI_MODEL', 'claude-haiku-5-5');

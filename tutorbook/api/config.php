<?php
/* TutorBook demo at smrgraphics.co.uk/tutorbook. This repo is public: no keys, passwords or secrets in here.
   The live chat borrows the AI key saved in SMR Admin through ai-bridge.php. */
if (!defined('TB_API')) { http_response_code(404); exit; }
require_once __DIR__ . '/ai-bridge.php';

define('TB_PRIVATE_DIR', tb_bridge_data_dir());

// Only used on a clean install. The demo installs the sample data from seed-demo.json instead.
define('TB_OWNER_NAME', 'Saif Ali');
define('TB_OWNER_EMAIL', 'owner@tutorbook.example');
define('TB_OWNER_PASSWORD', bin2hex(random_bytes(12)));
define('TB_OWNER_PIN', (string) random_int(100000, 999999));
define('TB_SEED_DEMO', true);

define('TB_TIMEZONE', 'Europe/London');
define('TB_MAIL_FROM', 'noreply@smrgraphics.co.uk');
// Demo copy: mail meant for the real TutorBook goes to SMR instead. Visitors' own emails (their chat link) still go to them.
define('TB_MAIL_MAP', ['info@tutorbooklearning.com' => 'summar@smrgraphics.co.uk']);

define('TB_APP_URL', (isset($_SERVER['HTTP_HOST']) ? ('https://' . $_SERVER['HTTP_HOST'] . rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/')) : 'https://smrgraphics.co.uk/tutorbook'));
define('TB_CRON_KEY', '');
define('TB_META_VERIFY', '');

// Live chat: Claude Haiku 5.5 only, and at most $5 a month from TutorBook's side (SMR's own AI limit also applies).
define('TB_AI_MODEL', 'claude-haiku-5-5');
define('TB_AI_CAP_MAX', 5);

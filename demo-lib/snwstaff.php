<?php
/* SnW Staff (Smash N Wings, Bedford): clock in/out, hours, stock, cleaning, temperatures.
   Own SQLite file in private storage. Shared by snwstaff/api.php, admin.php and photo.php. */
if (!defined('SMR_DEMO')) { http_response_code(404); exit; }

const SW_DEV_COOKIE = 'sw_dev';
const SW_ME_COOKIE = 'sw_me';
/* Modules: on at launch / built but off until the owner turns them on. */
const SW_MOD_DEFAULT = ['clock' => 1, 'now' => 1, 'sales' => 1, 'cashup' => 1, 'petty' => 1, 'goodsin' => 1, 'waste' => 1, 'daily' => 1, 'stock' => 1,
    'clean' => 1, 'temps' => 1, 'handover' => 1, 'news' => 1, 'help' => 1,
    'rota' => 0, 'training' => 0, 'maint' => 0, 'reviews' => 0, 'prep' => 0, 'orders' => 0, 'pack' => 0, 'allergens' => 0];
const SW_ALLERGENS = ['Celery', 'Cereals with gluten', 'Crustaceans', 'Eggs', 'Fish', 'Lupin', 'Milk', 'Molluscs', 'Mustard', 'Tree nuts', 'Peanuts', 'Sesame', 'Soya', 'Sulphites'];
const SW_CATS = ['frozen' => 'Frozen', 'chilled' => 'Chilled', 'dry' => 'Dry & ambient', 'sauce' => 'Sauces & dips', 'drinks' => 'Drinks',
    'pack' => 'Packaging', 'clean' => 'Cleaning & chemicals', 'small' => 'Smallwares & utensils', 'equip' => 'Equipment', 'paper' => 'Paper & till'];

function sw_dir(string $sub = ''): string {
    $d = private_dir() . '/snwstaff' . ($sub !== '' ? '/' . $sub : '');
    if (!is_dir($d)) @mkdir($d, 0750, true);
    return $d;
}

function sw_db(): PDO {
    static $p = null;
    if ($p) return $p;
    $p = new PDO('sqlite:' . sw_dir() . '/snw.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $p->exec('PRAGMA busy_timeout = 5000'); $p->exec('PRAGMA journal_mode = WAL');
    $p->exec("CREATE TABLE IF NOT EXISTS sw_kv (k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE IF NOT EXISTS sw_staff (id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT DEFAULT '', pin_hash TEXT DEFAULT '', rate_p INTEGER DEFAULT 0,
        start_date TEXT DEFAULT '', phone TEXT DEFAULT '', email TEXT DEFAULT '', ni TEXT DEFAULT '', dob TEXT DEFAULT '', address TEXT DEFAULT '',
        emergency TEXT DEFAULT '', notes TEXT DEFAULT '', usual TEXT DEFAULT '{}', ref_photo TEXT DEFAULT '', color TEXT DEFAULT '', active INTEGER DEFAULT 1, created_at INTEGER);
    CREATE TABLE IF NOT EXISTS sw_devices (id INTEGER PRIMARY KEY, name TEXT, token_hash TEXT UNIQUE, created_at INTEGER, last_seen INTEGER, revoked INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS sw_pair (code TEXT PRIMARY KEY, name TEXT, expires INTEGER);
    CREATE TABLE IF NOT EXISTS sw_tix (id TEXT PRIMARY KEY, staff_id INTEGER, device_id INTEGER, readonly INTEGER DEFAULT 0, expires INTEGER);
    CREATE TABLE IF NOT EXISTS sw_shifts (id INTEGER PRIMARY KEY, staff_id INTEGER, in_at INTEGER, out_at INTEGER, in_photo TEXT DEFAULT '', out_photo TEXT DEFAULT '',
        in_dev INTEGER, out_dev INTEGER, flags TEXT DEFAULT '', note TEXT DEFAULT '', voided INTEGER DEFAULT 0);
    CREATE INDEX IF NOT EXISTS sw_shifts_st ON sw_shifts (staff_id, in_at);
    CREATE TABLE IF NOT EXISTS sw_breaks (id INTEGER PRIMARY KEY, shift_id INTEGER, start_at INTEGER, end_at INTEGER, start_photo TEXT DEFAULT '', end_photo TEXT DEFAULT '');
    CREATE TABLE IF NOT EXISTS sw_weeks (wk TEXT PRIMARY KEY, approved_at INTEGER);
    CREATE TABLE IF NOT EXISTS sw_audit (id INTEGER PRIMARY KEY, at INTEGER, who TEXT, what TEXT, ref TEXT, old TEXT, new TEXT, reason TEXT);
    CREATE TABLE IF NOT EXISTS sw_items (id INTEGER PRIMARY KEY, name TEXT NOT NULL, cat TEXT, aliases TEXT DEFAULT '', supplier TEXT DEFAULT '', brand TEXT DEFAULT '', pack TEXT DEFAULT '',
        size REAL, unit TEXT DEFAULT '', per_pack INTEGER, multipack INTEGER DEFAULT 0, location TEXT DEFAULT '', par REAL, min_level REAL, halal TEXT DEFAULT '', notes TEXT DEFAULT '',
        equip INTEGER DEFAULT 0, qty REAL, cond TEXT DEFAULT '', issue TEXT DEFAULT '', issue_photo TEXT DEFAULT '', model TEXT DEFAULT '', serial TEXT DEFAULT '', warranty TEXT DEFAULT '',
        counted_at INTEGER, counted_by TEXT DEFAULT '', updated_at INTEGER, active INTEGER DEFAULT 1);
    CREATE TABLE IF NOT EXISTS sw_batches (id INTEGER PRIMARY KEY, item_id INTEGER, expiry TEXT, qty TEXT DEFAULT '', note TEXT DEFAULT '', by_name TEXT, at INTEGER, done INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS sw_counts (id INTEGER PRIMARY KEY, at INTEGER, by_name TEXT, lines INTEGER, note TEXT DEFAULT '');
    CREATE TABLE IF NOT EXISTS sw_count_lines (count_id INTEGER, item_id INTEGER, qty REAL);
    CREATE TABLE IF NOT EXISTS sw_reports (id INTEGER PRIMARY KEY, at INTEGER, by_name TEXT, kind TEXT, item_id INTEGER, text TEXT DEFAULT '', photo TEXT DEFAULT '', resolved_at INTEGER);
    CREATE TABLE IF NOT EXISTS sw_waste (id INTEGER PRIMARY KEY, at INTEGER, by_name TEXT, item_id INTEGER, qty TEXT, reason TEXT, note TEXT DEFAULT '');
    CREATE TABLE IF NOT EXISTS sw_tasks (id INTEGER PRIMARY KEY, title TEXT, freq TEXT, area TEXT DEFAULT '', photo INTEGER DEFAULT 0, sort INTEGER DEFAULT 100, active INTEGER DEFAULT 1);
    CREATE TABLE IF NOT EXISTS sw_done (id INTEGER PRIMARY KEY, task_id INTEGER, pkey TEXT, by_name TEXT, at INTEGER, photo TEXT DEFAULT '', note TEXT DEFAULT '');
    CREATE INDEX IF NOT EXISTS sw_done_k ON sw_done (task_id, pkey);
    CREATE TABLE IF NOT EXISTS sw_temps (id INTEGER PRIMARY KEY, at INTEGER, by_name TEXT, point TEXT, kind TEXT, value REAL, ok INTEGER, action TEXT DEFAULT '', item TEXT DEFAULT '');
    CREATE TABLE IF NOT EXISTS sw_notes (id INTEGER PRIMARY KEY, at INTEGER, by_name TEXT, text TEXT, kind TEXT DEFAULT 'handover');
    CREATE TABLE IF NOT EXISTS sw_reads (note_id INTEGER, staff_id INTEGER, at INTEGER, PRIMARY KEY (note_id, staff_id));
    CREATE TABLE IF NOT EXISTS sw_fails (k TEXT, at INTEGER);
    CREATE TABLE IF NOT EXISTS sw_rec (id INTEGER PRIMARY KEY, kind TEXT, day TEXT, at INTEGER, by_name TEXT, staff_id INTEGER, data TEXT, photos TEXT DEFAULT '[]', status TEXT DEFAULT '');
    CREATE INDEX IF NOT EXISTS sw_rec_k ON sw_rec (kind, day);
    CREATE TABLE IF NOT EXISTS sw_subs (endpoint TEXT PRIMARY KEY, staff_id INTEGER, p256dh TEXT, auth TEXT, at INTEGER);
    CREATE TABLE IF NOT EXISTS sw_due (k TEXT PRIMARY KEY, due_at INTEGER, snooze_until INTEGER DEFAULT 0, snooze_by TEXT DEFAULT '', staff_push INTEGER DEFAULT 0, owner_push INTEGER DEFAULT 0, done_at INTEGER, late_min INTEGER);");
    foreach (['ALTER TABLE sw_items ADD COLUMN daily INTEGER DEFAULT 0', 'ALTER TABLE sw_items ADD COLUMN cost REAL', 'ALTER TABLE sw_counts ADD COLUMN kind TEXT DEFAULT \'full\'', 'ALTER TABLE sw_counts ADD COLUMN day TEXT', 'ALTER TABLE sw_waste ADD COLUMN photo TEXT DEFAULT \'\'', 'ALTER TABLE sw_waste ADD COLUMN cost REAL'] as $q) { try { $p->exec($q); } catch (Throwable $e) {} }
    sw_seed($p);
    return $p;
}

function sw_kv(string $k, $def = null) { $s = sw_db()->prepare('SELECT v FROM sw_kv WHERE k = ?'); $s->execute([$k]); $v = $s->fetchColumn(); return $v === false ? $def : json_decode($v, true); }
function sw_kv_set(string $k, $v): void { sw_db()->prepare('INSERT INTO sw_kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')->execute([$k, json_encode($v, JSON_UNESCAPED_UNICODE)]); }

function sw_settings(): array {
    $d = ['open' => '17:00', 'close' => '01:00', 'grace' => 5, 'max_shift_h' => 14, 'shop' => 'Smash N Wings', 'staff_pay_view' => false,
        'points' => [
            ['n' => 'Upright fridge', 'k' => 'fridge'], ['n' => 'Under-counter fridge', 'k' => 'fridge'], ['n' => 'Prep fridge', 'k' => 'fridge'],
            ['n' => 'Drinks fridge', 'k' => 'fridge'], ['n' => 'Chest freezer', 'k' => 'freezer'], ['n' => 'Upright freezer', 'k' => 'freezer'],
            ['n' => 'Hot holding', 'k' => 'hot']],
        'modules' => SW_MOD_DEFAULT,
        'sales_slots' => ['21:00', 'close'], 'temp_times' => ['17:30', '23:00'], 'float' => 100,
        'channels' => [
            ['n' => 'Cash', 'photo' => 1, 'help' => 'Print or open the cash total on the till (the X report / sales report). Take a photo of the screen or slip.'],
            ['n' => 'Card', 'photo' => 1, 'help' => 'On the card machine, open the totals / X report for today. Take a photo of the slip or screen.'],
            ['n' => 'Just Eat', 'photo' => 1, 'help' => 'On the Just Eat tablet, find the orders / daily summary screen. Count the orders since the last log and photo the screen.'],
            ['n' => 'Uber Eats', 'photo' => 1, 'help' => 'On the Uber Eats tablet, find the orders / daily summary screen. Count the orders since the last log and photo the screen.'],
            ['n' => 'Deliveroo', 'photo' => 1, 'help' => 'On the Deliveroo tablet, find the orders / daily summary screen. Count the orders since the last log and photo the screen.'],
            ['n' => 'FoodHub', 'photo' => 1, 'help' => 'On the FoodHub tablet, find the orders / daily summary screen. Count the orders since the last log and photo the screen.']],
        'deliveries' => [], 'prep' => [], 'induction' => ['Shown round the shop and fire exits', 'Hand washing and hairnet rules', 'Allergens: how to answer customers', 'Clock in / out on the tablet', 'Cleaning and temperature checks', 'Fryer and griddle safety', 'What to do in an emergency'],
        'reviews' => []];
    $s = sw_kv('settings', []);
    $o = array_merge($d, is_array($s) ? $s : []);
    $o['modules'] = array_merge(SW_MOD_DEFAULT, is_array($o['modules']) ? $o['modules'] : []);
    return $o;
}

/* Food safety limits (FSA / council guidance): fridges 5°C or colder (8°C legal max), freezers -18°C or colder,
   hot holding 63°C or hotter, cooking / reheating 75°C core. Deliveries: chilled ≤ 8°C, frozen ≤ -15°C. */
function sw_temp_ok(string $kind, float $v, string $sub = ''): bool {
    if ($kind === 'fridge') return $v <= 5;
    if ($kind === 'freezer') return $v <= -18;
    if ($kind === 'hot') return $v >= 63;
    if ($kind === 'cook') return $v >= 75;
    if ($kind === 'delivery') return $sub === 'frozen' ? $v <= -15 : $v <= 8;
    return true;
}

function sw_seed(PDO $p): void {
    if (sw_kv_raw($p, 'seeded1')) return;
    $f = __DIR__ . '/snwstaff-seed.php';
    $items = is_file($f) ? (include $f) : [];
    $st = $p->prepare('INSERT INTO sw_items (name, cat, aliases, supplier, brand, pack, size, unit, location, halal, notes, equip, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)');
    $p->beginTransaction();
    foreach ($items ?: [] as $i) {
        $st->execute([$i['name'], $i['cat'], $i['aliases'] ?? '', $i['supplier'] ?? '', $i['brand'] ?? '', $i['pack'] ?? '', $i['size'] ?? null, $i['unit'] ?? '',
            $i['location'] ?? '', $i['halal'] ?? '', $i['notes'] ?? '', in_array($i['cat'], ['equip', 'small'], true) ? 1 : 0, time()]);
    }
    $tasks = [
        ['open', 'Wash hands, apron and hairnet on', 'You'], ['open', 'Turn on fryers, griddle and hot holding', 'Kitchen'],
        ['open', 'Check fridges and freezers are cold (log temps)', 'Kitchen'], ['open', 'Check use-by dates, bin anything out of date', 'Kitchen'],
        ['open', 'Sanitise prep tables and chopping boards', 'Kitchen'], ['open', 'Fill sauces, dips and toppings', 'Kitchen'],
        ['open', 'Soap, paper towels and hot water at the hand sink', 'Kitchen'], ['open', 'Turn on till, card machine and delivery tablets', 'Counter'],
        ['open', 'Clean counter, tables and door glass', 'Front'],
        ['close', 'Clean and scrape the griddle', 'Kitchen'], ['close', 'Filter or skim fryer oil, wipe the fryer', 'Kitchen'],
        ['close', 'Cover, label and date all food in the fridges', 'Kitchen'], ['close', 'Log fridge and freezer temps', 'Kitchen'],
        ['close', 'Wash all utensils, boards and trays', 'Kitchen'], ['close', 'Clean and sanitise all surfaces', 'Kitchen'],
        ['close', 'Sweep and mop the kitchen floor', 'Kitchen'], ['close', 'Empty all bins, new bin bags', 'Kitchen'],
        ['close', 'Clean front tables, sweep and mop front', 'Front'], ['close', 'Turn off fryers, griddle, hot holding and lights', 'Kitchen'],
        ['close', 'Count stock that is running low (report it)', 'Kitchen'], ['close', 'Lock the back door and shutters', 'Shop'],
        ['daily', 'Clean the microwave inside and out', 'Kitchen'], ['daily', 'Clean milkshake blender and jugs', 'Kitchen'],
        ['daily', 'Clean coffee machine and hot water dispenser', 'Kitchen'], ['daily', 'Clean the toilet and sink', 'Toilet'],
        ['daily', 'Wipe door handles, light switches and card machine', 'Shop'],
        ['weekly', 'Deep clean the fryers and change the oil', 'Kitchen'], ['weekly', 'Clean inside fridges (shelves and seals)', 'Kitchen'],
        ['weekly', 'Clean extractor hood and filters', 'Kitchen'], ['weekly', 'Clean behind and under equipment', 'Kitchen'],
        ['weekly', 'Defrost / clean freezer if iced up', 'Kitchen'], ['weekly', 'Clean walls and splash backs', 'Kitchen'],
        ['weekly', 'Clean bins inside and out', 'Outside'], ['weekly', 'Check first aid kit is full', 'Shop'],
        ['monthly', 'Deep clean extractor ducts / canopy', 'Kitchen'], ['monthly', 'Descale coffee machine and hot water dispenser', 'Kitchen'],
        ['monthly', 'Check fire extinguishers and fire blanket are in place', 'Shop'], ['monthly', 'Test the probe thermometer (ice water 0°C, boiling 100°C)', 'Kitchen'],
        ['monthly', 'Pest check: droppings, holes, fly killer bulbs', 'Shop'], ['monthly', 'Clean light fittings and high shelves', 'Shop'],
    ];
    $ts = $p->prepare('INSERT INTO sw_tasks (freq, title, area, photo, sort) VALUES (?,?,?,?,?)');
    foreach ($tasks as $n => $t) $ts->execute([$t[0], $t[1], $t[2], preg_match('/griddle|fryer|floor|toilet|hood/i', $t[1]) ? 1 : 0, $n]);
    $daily = ['Beef mince', 'Chicken breast', 'Chicken wings', 'Chicken nuggets', 'Steak burgers', 'Martin', 'Brioche', 'American cheese', 'Mozzarella', 'Fries', 'Frying oil',
        'Mayonnaise', 'Ketchup (bulk)', 'Lamb bacon', 'Canned drinks', 'Milk (shakes)', 'Ice cream', 'Burger / food boxes', 'Cold cups', 'Carrier bags medium', 'Napkins'];
    $u = $p->prepare('UPDATE sw_items SET daily = 1 WHERE id = (SELECT id FROM sw_items WHERE name LIKE ? ORDER BY id LIMIT 1)');
    foreach ($daily as $d) $u->execute([$d . '%']);
    $p->prepare("INSERT INTO sw_kv (k, v) VALUES ('help', ?)")->execute([json_encode(sw_help_seed(), JSON_UNESCAPED_UNICODE)]);
    $p->prepare("INSERT INTO sw_kv (k, v) VALUES ('allergens', ?)")->execute([json_encode(sw_allergen_seed(), JSON_UNESCAPED_UNICODE)]);
    $p->prepare("INSERT INTO sw_kv (k, v) VALUES ('seeded1', '1')")->execute();
    $p->commit();
}
function sw_kv_raw(PDO $p, string $k) { $s = $p->prepare('SELECT v FROM sw_kv WHERE k = ?'); $s->execute([$k]); return $s->fetchColumn(); }

/* The shop day runs 06:00 to 06:00, so a shift that ends at 1am belongs to the day it started. */
function sw_day(int $t): string { return date('Y-m-d', $t - 6 * 3600); }
function sw_week_start(string $day): string { $t = strtotime($day . ' 12:00'); return date('Y-m-d', $t - ((int) date('N', $t) - 1) * 86400); }
function sw_pkey(string $freq, int $t): string {
    $d = sw_day($t);
    if ($freq === 'weekly') return 'w' . sw_week_start($d);
    if ($freq === 'monthly') return 'm' . substr($d, 0, 7);
    return 'd' . $d;
}

/* Close time as a timestamp for the shop day that started at $day (close after midnight = next calendar day). */
function sw_close_ts(string $day): int {
    $s = sw_settings();
    $c = strtotime($day . ' ' . $s['close']);
    if ($s['close'] < $s['open']) $c += 86400;
    return $c;
}

function sw_fail(string $k): void { sw_db()->prepare('INSERT INTO sw_fails (k, at) VALUES (?, ?)')->execute([$k, time()]); }
function sw_too_many(string $k, int $max, int $win): bool { $s = sw_db()->prepare('SELECT COUNT(*) FROM sw_fails WHERE k = ? AND at > ?'); $s->execute([$k, time() - $win]); return (int) $s->fetchColumn() >= $max; }

function sw_audit(string $who, string $what, string $ref, $old, $new, string $reason = ''): void {
    sw_db()->prepare('INSERT INTO sw_audit (at, who, what, ref, old, new, reason) VALUES (?,?,?,?,?,?,?)')
        ->execute([time(), $who, $what, $ref, is_string($old) ? $old : json_encode($old, JSON_UNESCAPED_UNICODE), is_string($new) ? $new : json_encode($new, JSON_UNESCAPED_UNICODE), $reason]);
}

function sw_push(string $title, string $body, string $tag, int $every = 600): void {
    if ($every > 0) { $last = (int) sw_kv('push:' . $tag, 0); if (time() - $last < $every) return; sw_kv_set('push:' . $tag, time()); }
    $f = __DIR__ . '/push.php';
    if (!is_file($f)) return;
    require_once $f;
    if (function_exists('push_all')) { try { push_all($title, $body, '/demo-admin/#snw', 'snw-' . $tag); } catch (Throwable $e) {} }
}

/* Save a base64 JPEG (selfie or photo) into private storage. Returns its file name or ''. */
function sw_save_photo(string $b64, string $kind): string {
    if (!preg_match('#^data:image/(jpeg|png|webp);base64,#', $b64, $m)) return '';
    $raw = base64_decode(substr($b64, strpos($b64, ',') + 1), true);
    if ($raw === false || strlen($raw) < 2500 || strlen($raw) > 3_000_000) return '';
    $info = @getimagesizefromstring($raw);
    if (!$info || $info[0] < 120 || $info[1] < 120) return '';
    $ext = $m[1] === 'jpeg' ? 'jpg' : $m[1];
    $name = $kind . '-' . date('Ymd-His') . '-' . bin2hex(random_bytes(6)) . '.' . $ext;
    $dir = sw_dir('p/' . date('Ym'));
    file_put_contents($dir . '/' . $name, $raw);
    return date('Ym') . '/' . $name;
}
function sw_photo_path(string $f): ?string {
    if (!preg_match('#^(\d{6})/([a-z]+-\d{8}-\d{6}-[a-f0-9]{12}\.(jpg|png|webp))$#', $f, $m)) return null;
    $p = sw_dir() . '/p/' . $m[1] . '/' . $m[2];
    return is_file($p) ? $p : null;
}

/* Devices: shop tablets carry a token issued after a pairing code from the owner. */
function sw_device(): ?array {
    $raw = $_SERVER['HTTP_X_SW_DEV'] ?? ($_COOKIE[SW_DEV_COOKIE] ?? '');
    if (!preg_match('/^[A-Za-z0-9_-]{30,64}$/', $raw)) return null;
    $s = sw_db()->prepare('SELECT * FROM sw_devices WHERE token_hash = ? AND revoked = 0');
    $s->execute([hash('sha256', $raw)]);
    $d = $s->fetch() ?: null;
    if ($d && time() - (int) $d['last_seen'] > 60) sw_db()->prepare('UPDATE sw_devices SET last_seen = ? WHERE id = ?')->execute([time(), $d['id']]);
    return $d;
}

/* Staff ticket after a PIN: tablet tickets last 3 minutes of quiet (renewed on use), phone tickets 30 days, read-only. */
function sw_ticket(?array $dev): ?array {
    $raw = $_SERVER['HTTP_X_SW_STAFF'] ?? '';
    $ro = false;
    if ($raw === '') { $raw = $_COOKIE[SW_ME_COOKIE] ?? ''; $ro = true; }
    if (!preg_match('/^[A-Za-z0-9_-]{30,64}$/', $raw)) return null;
    $s = sw_db()->prepare('SELECT t.*, s.name, s.role, s.active FROM sw_tix t JOIN sw_staff s ON s.id = t.staff_id WHERE t.id = ? AND t.expires > ?');
    $s->execute([hash('sha256', $raw), time()]);
    $t = $s->fetch();
    if (!$t || !(int) $t['active']) return null;
    if (!(int) $t['readonly']) {
        if (!$dev || (int) $t['device_id'] !== (int) $dev['id']) return null;
        sw_db()->prepare('UPDATE sw_tix SET expires = ? WHERE id = ?')->execute([time() + 180, $t['id']]);
    }
    return $t;
}
function sw_new_ticket(int $staff, int $dev, bool $ro): string {
    $raw = rand_token(32);
    sw_db()->prepare('INSERT INTO sw_tix (id, staff_id, device_id, readonly, expires) VALUES (?,?,?,?,?)')->execute([hash('sha256', $raw), $staff, $dev, $ro ? 1 : 0, time() + ($ro ? 30 * 86400 : 180)]);
    if (random_int(1, 20) === 1) sw_db()->prepare('DELETE FROM sw_tix WHERE expires < ?')->execute([time()]);
    return $raw;
}

/* Who matches this PIN (PINs are unique per active member). */
function sw_staff_by_pin(string $pin, ?string $name = null): ?array {
    if (!preg_match('/^\d{4}$/', $pin)) return null;
    $rows = sw_db()->query('SELECT * FROM sw_staff WHERE active = 1 AND pin_hash != ""')->fetchAll();
    foreach ($rows as $r) {
        if ($name !== null && mb_strtolower(trim($r['name'])) !== mb_strtolower(trim($name)) && mb_strtolower(explode(' ', trim($r['name']))[0]) !== mb_strtolower(trim($name))) continue;
        if (password_verify($pin, $r['pin_hash'])) return $r;
    }
    return null;
}
function sw_pin_taken(string $pin, int $except): bool {
    foreach (sw_db()->query('SELECT id, pin_hash FROM sw_staff WHERE active = 1 AND pin_hash != ""')->fetchAll() as $r)
        if ((int) $r['id'] !== $except && password_verify($pin, $r['pin_hash'])) return true;
    return false;
}

function sw_open_shift(int $staff): ?array {
    $s = sw_db()->prepare('SELECT * FROM sw_shifts WHERE staff_id = ? AND out_at IS NULL AND voided = 0 ORDER BY in_at DESC LIMIT 1');
    $s->execute([$staff]);
    return $s->fetch() ?: null;
}
function sw_open_break(int $shift): ?array {
    $s = sw_db()->prepare('SELECT * FROM sw_breaks WHERE shift_id = ? AND end_at IS NULL LIMIT 1');
    $s->execute([$shift]);
    return $s->fetch() ?: null;
}
function sw_state(int $staff): array {
    $sh = sw_open_shift($staff);
    if (!$sh) return ['in' => false];
    $b = sw_open_break((int) $sh['id']);
    return ['in' => true, 'since' => (int) $sh['in_at'], 'break' => $b ? (int) $b['start_at'] : 0, 'shift' => (int) $sh['id']];
}

/* Paid minutes of a shift (breaks taken off). Open shifts count up to now. */
function sw_shift_mins(array $sh, array $breaks): int {
    $end = $sh['out_at'] !== null ? (int) $sh['out_at'] : time();
    $m = max(0, $end - (int) $sh['in_at']);
    foreach ($breaks as $b) $m -= max(0, (($b['end_at'] !== null ? (int) $b['end_at'] : min(time(), $end))) - (int) $b['start_at']);
    return (int) round(max(0, $m) / 60);
}

/* Shifts with breaks for staff between two shop days (inclusive). */
function sw_shifts(?int $staff, string $from, string $to): array {
    $a = strtotime($from . ' 06:00'); $b = strtotime($to . ' 06:00') + 86400;
    $q = 'SELECT sh.*, s.name FROM sw_shifts sh JOIN sw_staff s ON s.id = sh.staff_id WHERE sh.in_at >= ? AND sh.in_at < ? AND sh.voided = 0' . ($staff ? ' AND sh.staff_id = ?' : '') . ' ORDER BY sh.in_at';
    $s = sw_db()->prepare($q); $s->execute($staff ? [$a, $b, $staff] : [$a, $b]);
    $rows = $s->fetchAll();
    if (!$rows) return [];
    $ids = implode(',', array_map(fn($r) => (int) $r['id'], $rows));
    $br = [];
    foreach (sw_db()->query("SELECT * FROM sw_breaks WHERE shift_id IN ($ids) ORDER BY start_at") as $b) $br[(int) $b['shift_id']][] = $b;
    foreach ($rows as &$r) {
        $r['breaks'] = $br[(int) $r['id']] ?? [];
        $r['mins'] = sw_shift_mins($r, $r['breaks']);
        $r['day'] = sw_day((int) $r['in_at']);
        $r['bmins'] = 0;
        foreach ($r['breaks'] as $b) $r['bmins'] += (int) round(((($b['end_at'] ?? time())) - $b['start_at']) / 60);
    }
    return $rows;
}

/* Background checks: forgotten clock-outs, people who haven't clocked in, missing temperature checks. At most every 2 minutes. */
function sw_tick(): void {
    $last = (int) sw_kv('tick', 0);
    if (time() - $last < 120) return;
    sw_kv_set('tick', time());
    try { sw_alarm_tick(); } catch (Throwable $e) {}
    // Expiring certificates and maintenance due (only when those modules are on)
    if (sw_mod('training') || sw_mod('maint')) {
        foreach (sw_db()->query("SELECT * FROM sw_rec WHERE kind IN ('cert','maint') AND status != 'old'")->fetchAll() as $r) {
            $d = json_decode($r['data'], true) ?: []; $due = $d['expires'] ?? ($d['next'] ?? '');
            if (!preg_match('/^\d{4}-\d\d-\d\d$/', $due)) continue;
            $left = (int) floor((strtotime($due) - time()) / 86400);
            if ($left <= ($r['kind'] === 'cert' ? 30 : 7)) sw_push('SnW: ' . ($r['kind'] === 'cert' ? 'certificate' : 'maintenance') . ' due', ($d['title'] ?? $d['type'] ?? '') . ' · ' . ($d['who'] ?? '') . ' · ' . $due, 'exp-' . $r['id'], 7 * 86400);
        }
    }
    $set = sw_settings();
    $p = sw_db();
    foreach ($p->query('SELECT sh.*, s.name FROM sw_shifts sh JOIN sw_staff s ON s.id = sh.staff_id WHERE sh.out_at IS NULL AND sh.voided = 0')->fetchAll() as $sh) {
        $in = (int) $sh['in_at'];
        $close = sw_close_ts(sw_day($in));
        $limit = min($in + (int) $set['max_shift_h'] * 3600, max($close + 3600, $in + 3600));
        if (time() < $limit) continue;
        $out = $close > $in && $close < time() ? $close : $in + (int) $set['max_shift_h'] * 3600;
        $p->prepare('UPDATE sw_breaks SET end_at = ? WHERE shift_id = ? AND end_at IS NULL')->execute([$out, $sh['id']]);
        $p->prepare('UPDATE sw_shifts SET out_at = ?, flags = ? WHERE id = ?')->execute([$out, sw_add_flag($sh['flags'], 'forgot-out'), $sh['id']]);
        sw_audit('System', 'auto clock-out', 'shift ' . $sh['id'], '', date('D H:i', $out), 'No clock-out by ' . date('H:i', $limit) . '. Check the real time.');
        sw_push('SnW: ' . $sh['name'] . ' didn\'t clock out', 'Shift from ' . date('D H:i', $in) . ' was closed at ' . date('H:i', $out) . '. Check and fix the time.', 'out-' . $sh['id'], 0);
    }
    // Not clocked in by their usual start + 20 min
    $now = time(); $day = sw_day($now); $dow = (int) date('N', strtotime($day . ' 12:00'));
    foreach ($p->query('SELECT id, name, usual FROM sw_staff WHERE active = 1')->fetchAll() as $s) {
        $u = json_decode($s['usual'] ?: '{}', true) ?: [];
        $st = $u[(string) $dow] ?? '';
        if (!preg_match('/^\d\d:\d\d$/', $st)) continue;
        $t = strtotime($day . ' ' . $st); if ($st < '06:00') $t += 86400;
        if ($now < $t + 1200 || $now > $t + 4 * 3600) continue;
        $q = $p->prepare('SELECT COUNT(*) FROM sw_shifts WHERE staff_id = ? AND in_at > ? AND voided = 0'); $q->execute([$s['id'], $t - 4 * 3600]);
        if ((int) $q->fetchColumn() > 0) continue;
        sw_push('SnW: ' . $s['name'] . ' hasn\'t clocked in', 'Usually starts at ' . $st . '. Not clocked in yet.', 'nocin-' . $s['id'] . '-' . $day, 0);
    }
}
function sw_add_flag(string $flags, string $f): string { $a = array_filter(explode(',', $flags)); if (!in_array($f, $a, true)) $a[] = $f; return implode(',', $a); }

/* Things the owner should look at (badge in SMR Admin). */
function sw_alerts(): array {
    $p = sw_db();
    $wkStart = strtotime(sw_week_start(sw_day(time())) . ' 06:00') - 7 * 86400;
    $flags = (int) $p->query("SELECT COUNT(*) FROM sw_shifts WHERE voided = 0 AND flags != '' AND in_at > $wkStart AND note NOT LIKE '%[ok]%'")->fetchColumn();
    $reports = (int) $p->query('SELECT COUNT(*) FROM sw_reports WHERE resolved_at IS NULL')->fetchColumn();
    $temps = (int) $p->query('SELECT COUNT(*) FROM sw_temps WHERE ok = 0 AND at > ' . (time() - 86400 * 2))->fetchColumn();
    $exp = (int) $p->query("SELECT COUNT(*) FROM sw_batches WHERE done = 0 AND expiry <= '" . date('Y-m-d', time() + 86400 * 3) . "'")->fetchColumn();
    $hol = (int) $p->query("SELECT COUNT(*) FROM sw_rec WHERE kind = 'holiday' AND status = 'pending'")->fetchColumn();
    $short = (int) $p->query("SELECT COUNT(*) FROM sw_rec WHERE kind = 'cashup' AND status = 'short' AND at > " . (time() - 7 * 86400))->fetchColumn();
    return ['flags' => $flags, 'reports' => $reports, 'temps' => $temps, 'expiry' => $exp, 'holiday' => $hol, 'short' => $short, 'total' => $flags + $reports + $temps + $exp + $hol + $short];
}

function sw_mod(string $m): bool { return !empty(sw_settings()['modules'][$m]); }

/* Help cards: safety-first wording, the owner edits them. */
function sw_help_seed(): array {
    $w = [
        ['Fryer fire', "1. Do NOT use water. Never move the fryer.\n2. Turn the fryer off at the switch / gas if you can reach it safely.\n3. Use the fire blanket or the wet chemical (yellow label) extinguisher only.\n4. If it doesn't go out fast: everyone out, call 999, then call the owner."],
        ['Someone is hurt', "1. Serious (bleeding a lot, burn bigger than a hand, can't breathe, passed out): call 999 now.\n2. Burns: cool under cold running water for 20 minutes. Don't use ice or creams.\n3. Cuts: press with a clean cloth, blue plaster.\n4. Use the first aid kit. Tell the owner. Write it in the handover note."],
        ['Customer has an allergic reaction', "1. Call 999 straight away if they have trouble breathing, a swollen face/lips/throat, or feel faint. Say \"anaphylaxis\".\n2. If they have an adrenaline pen (EpiPen), help them use it.\n3. Keep them sitting (or lying with legs up if faint). Don't leave them alone.\n4. Keep the food and the packaging. Call the owner."],
        ['Power cut', "1. Turn off fryers, griddle and equipment at the switches.\n2. Keep fridge and freezer doors shut.\n3. Stop taking orders: pause every delivery tablet.\n4. Call the owner. Note the time it went off and came back."],
        ['Card machine down', "1. Turn it off and on again. Check Wi-Fi / SIM signal.\n2. Tell customers: cash only for now. Pause the tablets if needed.\n3. Call the owner. Write it in the handover note."],
        ['Fridge or freezer too warm', "1. Check again with the probe in 15 minutes.\n2. Fridge above 8°C / freezer warmer than -15°C: move food to another fridge/freezer.\n3. High-risk food (meat, dairy) that's been warm for a long time: don't use it. Ask the owner.\n4. Log the temperature and what you did. Report the fridge as a problem."],
        ['Running out of an item', "1. Report it in the app (Stock → Running low / Out).\n2. Turn the item off on every delivery tablet and the till so nobody can order it.\n3. Tell the owner if it's a main item."],
        ['Delivery driver problem', "1. Stay calm and polite. Don't argue.\n2. Check the order number on the tablet. Wrong or missing order: report it in the app on that tablet.\n3. Rude or threatening: don't hand over food, call the owner. Danger: call 999."],
        ['Gas smell', "1. Turn off the gas at the main valve if safe.\n2. No switches, no flames, open doors and windows.\n3. Everyone out. Call the gas emergency line 0800 111 999.\n4. Call the owner."],
    ];
    $o = []; $i = 1;
    foreach ($w as $x) $o[] = ['id' => $i++, 'kind' => 'what', 'title' => $x[0], 'body' => $x[1]];
    $h = [['Smash patty', "Ball of beef mince, put on a very hot griddle, smash flat with the press straight away, season, flip when the edges go crispy, cheese on, done."],
        ['Frying chicken', "Oil at the right heat. Chicken goes in away from you. Cook until the inside is 75°C or hotter (check with the probe). Rest on the rack."]];
    foreach ($h as $x) $o[] = ['id' => $i++, 'kind' => 'how', 'title' => $x[0], 'body' => $x[1] . "\n\n(Owner: edit this with your own recipe and amounts.)"];
    return $o;
}

/* Allergens: only what the menu name/description itself proves. Everything else "To confirm". Never guessed. */
function sw_allergen_seed(): array {
    $f = __DIR__ . '/snwstaff-menu.php';
    $menu = is_file($f) ? (include $f) : [];
    $o = [];
    foreach ($menu ?: [] as $m) {
        $txt = mb_strtolower($m['name'] . ' ' . $m['desc']);
        $row = array_fill_keys(SW_ALLERGENS, '?');
        if (preg_match('/cheese|mozzarella|parmesan|milkshake|béchamel|bechamel/', $txt)) $row['Milk'] = 'y';
        if (preg_match('/shrimp|prawn/', $txt)) $row['Crustaceans'] = 'y';
        $o[] = ['name' => $m['name'], 'cat' => $m['cat'], 'a' => $row, 'confirmed' => false];
    }
    return $o;
}

/* ---------- money + sales ---------- */
function sw_rec_add(string $kind, string $who, int $staff, array $data, array $photos, string $day = '', string $status = ''): int {
    sw_db()->prepare('INSERT INTO sw_rec (kind, day, at, by_name, staff_id, data, photos, status) VALUES (?,?,?,?,?,?,?,?)')
        ->execute([$kind, $day ?: sw_day(time()), time(), $who, $staff, json_encode($data, JSON_UNESCAPED_UNICODE), json_encode($photos), $status]);
    return (int) sw_db()->lastInsertId();
}
function sw_recs(string $kind, string $from, string $to): array {
    $s = sw_db()->prepare('SELECT * FROM sw_rec WHERE kind = ? AND day >= ? AND day <= ? ORDER BY at');
    $s->execute([$kind, $from, $to]);
    $o = $s->fetchAll();
    foreach ($o as &$r) { $r['data'] = json_decode($r['data'], true) ?: []; $r['photos'] = json_decode($r['photos'], true) ?: []; }
    return $o;
}
/* Sales totals for a shop day: per channel orders + £. */
function sw_sales_day(string $day): array {
    $t = ['orders' => 0, 'total' => 0.0, 'ch' => [], 'logs' => 0];
    foreach (sw_recs('sales', $day, $day) as $r) {
        $t['logs']++;
        foreach ($r['data']['rows'] ?? [] as $ch => $v) {
            $o = (int) ($v['orders'] ?? 0); $m = (float) ($v['total'] ?? 0);
            $t['ch'][$ch] = ['orders' => ($t['ch'][$ch]['orders'] ?? 0) + $o, 'total' => round(($t['ch'][$ch]['total'] ?? 0) + $m, 2)];
            $t['orders'] += $o; $t['total'] += $m;
        }
    }
    $t['total'] = round($t['total'], 2);
    return $t;
}
function sw_petty_day(string $day): float { $s = 0.0; foreach (sw_recs('petty', $day, $day) as $r) $s += (float) ($r['data']['amount'] ?? 0); return round($s, 2); }

/* Slot time (shop day) as a timestamp. 'close' = closing time. */
function sw_slot_ts(string $day, string $slot): int {
    if ($slot === 'close') return sw_close_ts($day);
    $t = strtotime($day . ' ' . $slot);
    if ($slot < '06:00') $t += 86400;
    return $t;
}

/* What is due on this shop day, with alarm flags. Alarms only for: sales logs, daily stock check, temperatures, closing checks, cash-up. */
function sw_due_list(int $now): array {
    $set = sw_settings(); $m = $set['modules']; $day = sw_day($now); $p = sw_db();
    $open = sw_slot_ts($day, $set['open']); $close = sw_close_ts($day);
    if ($now < $open - 2 * 3600 || $now > $close + 3 * 3600) return [];
    $o = [];
    $since = (int) $p->query('SELECT MIN(created_at) FROM sw_devices')->fetchColumn();   // no alarms for things due before the first tablet was set up
    $add = function (string $k, string $kind, string $title, int $due, bool $done, bool $alarm, string $go, string $sub = '') use (&$o, $since) {
        $o[] = ['k' => $k, 'kind' => $kind, 'title' => $title, 'sub' => $sub, 'due' => $due, 'done' => $done, 'alarm' => $alarm && $since > 0 && $due >= $since, 'go' => $go];
    };
    if (!empty($m['clean'])) {
        foreach (['open' => [$open + 1800, 'Opening checks', false], 'close' => [$close - 900, 'Closing checks', true]] as $f => $x) {
            $q = $p->prepare("SELECT COUNT(*) FROM sw_tasks t WHERE t.active = 1 AND t.freq = ? AND NOT EXISTS (SELECT 1 FROM sw_done d WHERE d.task_id = t.id AND d.pkey = ?)");
            $q->execute([$f, 'd' . $day]); $left = (int) $q->fetchColumn();
            $add('chk-' . $f . '-' . $day, 'checks', $x[1], $x[0], $left === 0, $x[2], 'clean:' . $f, $left ? $left . ' left' : '');
        }
    }
    if (!empty($m['sales'])) {
        $logged = []; foreach (sw_recs('sales', $day, $day) as $r) $logged[$r['data']['slot'] ?? ''] = 1;
        foreach ($set['sales_slots'] as $sl) {
            $t = sw_slot_ts($day, $sl);
            $add('sales-' . $sl . '-' . $day, 'sales', 'Sales log · ' . ($sl === 'close' ? 'closing' : date('g:ia', $t)), $t, isset($logged[$sl]), true, 'sales:' . $sl);
        }
    }
    if (!empty($m['temps'])) {
        $pts = array_values(array_filter($set['points'], fn($x) => in_array($x['k'], ['fridge', 'freezer', 'hot'], true)));
        foreach ($set['temp_times'] as $tt) {
            $t = sw_slot_ts($day, $tt);
            $q = $p->prepare('SELECT DISTINCT point FROM sw_temps WHERE at >= ? AND at <= ?'); $q->execute([$t - 5400, $t + 4 * 3600]);
            $got = array_flip($q->fetchAll(PDO::FETCH_COLUMN)); $left = 0; foreach ($pts as $x) if (!isset($got[$x['n']])) $left++;
            $add('temp-' . $tt . '-' . $day, 'temps', 'Temperature check · ' . date('g:ia', $t), $t, $left === 0, true, 'temps', $left ? $left . ' to check' : '');
        }
    }
    if (!empty($m['daily'])) {
        $q = $p->prepare("SELECT COUNT(*) FROM sw_counts WHERE kind = 'daily' AND day = ?"); $q->execute([$day]);
        $add('daily-' . $day, 'daily', 'Daily stock check', $close - 1800, (int) $q->fetchColumn() > 0, true, 'daily');
    }
    if (!empty($m['cashup'])) {
        $add('cash-' . $day, 'cashup', 'Cash-up', $close, count(sw_recs('cashup', $day, $day)) > 0, true, 'cashup');
    }
    if (!empty($m['goodsin'])) {
        $dow = (string) date('N', strtotime($day . ' 12:00'));
        $gi = sw_recs('goodsin', $day, $day);
        foreach ($set['deliveries'] as $i => $d) {
            if (!in_array($dow, (array) ($d['days'] ?? []), true)) continue;
            $sup = mb_strtolower(trim($d['sup'] ?? ''));
            $done = false; foreach ($gi as $g) if ($sup !== '' && strpos(mb_strtolower($g['data']['from'] ?? ''), $sup) !== false) $done = true;
            $to = sw_slot_ts($day, $d['to'] ?? '23:59');
            $add('del-' . $i . '-' . $day, 'delivery', 'Delivery due · ' . ($d['sup'] ?? ''), sw_slot_ts($day, $d['from'] ?? '12:00'), $done, false, 'goodsin:' . ($d['sup'] ?? ''),
                trim(($d['from'] ?? '') . '–' . ($d['to'] ?? '') . ' ' . ($d['what'] ?? '')) . (!$done && $now > $to ? ' · LATE' : ''));
        }
    }
    usort($o, fn($a, $b) => $a['due'] <=> $b['due']);
    return $o;
}

/* Push to staff phones (their own subscriptions). */
function sw_push_staff(array $staffIds, string $title, string $body): void {
    if (!$staffIds || !function_exists('curl_init')) return;
    $f = __DIR__ . '/push.php'; if (!is_file($f)) return; require_once $f;
    $in = implode(',', array_map('intval', $staffIds));
    $payload = json_encode(['title' => $title, 'body' => $body, 'url' => '/snw/', 'tag' => 'snw-due'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    foreach (sw_db()->query("SELECT * FROM sw_subs WHERE staff_id IN ($in)")->fetchAll() as $s) {
        try {
            $ch = curl_init($s['endpoint']);
            curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_CONNECTTIMEOUT => 4,
                CURLOPT_POSTFIELDS => push_encrypt($payload, $s['p256dh'], $s['auth']),
                CURLOPT_HTTPHEADER => ['Content-Type: application/octet-stream', 'Content-Encoding: aes128gcm', 'TTL: 1800', 'Urgency: high', 'Authorization: ' . vapid_header($s['endpoint'])]]);
            curl_exec($ch); $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
            if ($code === 404 || $code === 410) sw_db()->prepare('DELETE FROM sw_subs WHERE endpoint = ?')->execute([$s['endpoint']]);
        } catch (Throwable $e) {}
    }
}

/* Alarms: record when each due thing became overdue, push staff phones every 10 min, owner once after 30 min, note how late it was done. */
function sw_alarm_tick(): void {
    $now = time(); $p = sw_db();
    $inIds = $p->query('SELECT DISTINCT staff_id FROM sw_shifts WHERE out_at IS NULL AND voided = 0')->fetchAll(PDO::FETCH_COLUMN);
    foreach (sw_due_list($now) as $d) {
        if (!$d['alarm']) continue;
        $row = $p->query('SELECT * FROM sw_due WHERE k = ' . $p->quote($d['k']))->fetch();
        if ($d['done']) {
            if ($row && !$row['done_at']) $p->prepare('UPDATE sw_due SET done_at = ?, late_min = ? WHERE k = ?')->execute([$now, max(0, (int) floor(($now - $d['due']) / 60)), $d['k']]);
            continue;
        }
        if ($now < $d['due']) continue;
        if (!$row) { $p->prepare('INSERT INTO sw_due (k, due_at) VALUES (?, ?)')->execute([$d['k'], $d['due']]); $row = ['staff_push' => 0, 'owner_push' => 0, 'snooze_until' => 0]; }
        if ((int) $row['snooze_until'] > $now) continue;
        if ($now - (int) $row['staff_push'] >= 600 && $inIds) {
            sw_push_staff($inIds, 'Due now: ' . $d['title'], 'Do it on the shop tablet.');
            $p->prepare('UPDATE sw_due SET staff_push = ? WHERE k = ?')->execute([$now, $d['k']]);
        }
        if (!(int) $row['owner_push'] && $now - $d['due'] >= 1800) {
            sw_push('SnW: not done', $d['title'] . ' is ' . (int) floor(($now - $d['due']) / 60) . ' min overdue.', 'due-' . $d['k'], 0);
            $p->prepare('UPDATE sw_due SET owner_push = ? WHERE k = ?')->execute([$now, $d['k']]);
        }
    }
}

/* Daily stock: usage = previous daily count + goods in − waste − this count. Unusual = more than 1.6× the average of earlier days (needs 3+ days). */
function sw_daily_usage(int $days = 14): array {
    $p = sw_db();
    $counts = $p->query("SELECT id, day FROM sw_counts WHERE kind = 'daily' AND day IS NOT NULL ORDER BY day")->fetchAll();
    $byDay = []; foreach ($counts as $c) $byDay[$c['day']] = (int) $c['id'];
    $days_ = array_keys($byDay); $o = [];
    $gi = []; foreach ($p->query("SELECT day, data FROM sw_rec WHERE kind IN ('goodsin','petty')")->fetchAll() as $r) foreach ((json_decode($r['data'], true)['lines'] ?? []) as $l) $gi[$r['day']][(int) ($l['id'] ?? 0)] = ($gi[$r['day']][(int) ($l['id'] ?? 0)] ?? 0) + (float) ($l['qty'] ?? 0);
    $ws = []; foreach ($p->query('SELECT at, item_id, qty FROM sw_waste')->fetchAll() as $w) { $d = sw_day((int) $w['at']); $ws[$d][(int) $w['item_id']] = ($ws[$d][(int) $w['item_id']] ?? 0) + (float) $w['qty']; }
    for ($i = 1; $i < count($days_); $i++) {
        $a = $days_[$i - 1]; $b = $days_[$i];
        $qa = []; foreach ($p->query('SELECT item_id, qty FROM sw_count_lines WHERE count_id = ' . $byDay[$a]) as $l) $qa[(int) $l['item_id']] = (float) $l['qty'];
        foreach ($p->query('SELECT item_id, qty FROM sw_count_lines WHERE count_id = ' . $byDay[$b]) as $l) {
            $id = (int) $l['item_id']; if (!isset($qa[$id])) continue;
            $in = 0; $wa = 0; foreach ($gi as $d => $x) if ($d > $a && $d <= $b) $in += $x[$id] ?? 0; foreach ($ws as $d => $x) if ($d > $a && $d <= $b) $wa += $x[$id] ?? 0;
            $o[$id][$b] = round($qa[$id] + $in - $wa - (float) $l['qty'], 2);
        }
    }
    return $o;
}

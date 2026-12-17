# TutorBook website and apps

A remake of tutorbooklearning.com: the public website, the parent and student portal, an installable staff app that replaces Teams, the online classroom and the admin back office. One folder, no build step.

## Try it

Open `index.html` through any web server (for example `python3 -m http.server`). With no PHP server behind it, the site runs in **demo mode**:

- Sample data is kept in your browser only. Names marked "sample" are not real people.
- Sign in from the Log in page with the demo buttons, or with `parent@tutorbook.example` / `student@tutorbook.example` and the password `tutorbook`. Staff PINs are 1111 (owner), 2222 (manager), 3333 to 6666 (tutors) and 7777 (office assistant).
- Every form on the site and in the portal saves into **Admin > Forms inbox**, including tutor applications with a CV. Unread forms show as badges in the menu, on the Overview and on the bell.
- To test a lesson with two people, open the same lesson in two tabs: one signed in as a tutor and one as a student. Each tab keeps its own sign-in.

## Go live

Hosting needs PHP 8.1 or newer with `pdo_sqlite`, `curl`, `fileinfo` and `mbstring` (standard on most UK shared hosting).

1. Upload the whole folder to the web root.
2. Visit the site once. `api/config.php` is created from `api/config.sample.php`. Edit it:
   - `TB_PRIVATE_DIR`: a folder **outside** the web root for the database, sessions and logs.
   - `TB_OWNER_EMAIL` and `TB_OWNER_PASSWORD`: the first owner sign-in. Change the password after signing in.
   - `TB_SEED_DEMO`: `false` for the real centre, `true` to install the sample data from `api/seed-demo.json`.
   - `TB_CRON_KEY` and `TB_META_VERIFY`: any long random strings.
3. Sign in as the owner, then go to **Admin > Settings and keys** and connect:
   - **Daily** (video): domain and API key from dashboard.daily.co. Without it, lessons fall back to the local test mode.
   - **Stripe** (cards): secret key, plus a webhook to `https://yoursite/api/stripe-webhook.php` for `checkout.session.completed`.
   - **GoCardless** (Direct Debit): access token.
   - **Ayrshare** (posting to Instagram, TikTok, Facebook, LinkedIn): API key.
   - **Meta** (Instagram and Facebook inbox) and **WhatsApp Cloud API**: tokens, plus a webhook to `https://yoursite/api/meta-webhook.php` with the verify token from `config.php`.
   - **Google Business Profile** and **Trustpilot** (reviews), and **SMTP** (email).
   Keys are stored in the private database and are never sent to the browser.
4. Add an hourly scheduled task: `php /path/to/api/cron.php` (or call `https://yoursite/api/cron.php?key=YOUR_CRON_KEY`). It posts scheduled social posts, sends reminders, marks overdue invoices, brings in new reviews, clears old enquiries and deletes tutor applications (and their CVs) after 12 months. CVs are kept in the private folder, never under the web root.

## Staff privileges

Each staff member has a role that sets their starting privileges. The owner can switch any privilege on or off per person in **Admin > Staff and permissions**. The menu only shows what a person may use, other screens show "Ask the owner for access", and the PHP API checks the same rules (`has_perm` in `api/bootstrap.php`).

| Role | Starts with |
| --- | --- |
| Tutor | Staff app only: timetable, chat, tasks, marking, hours and leave |
| Office assistant | Forms inbox, messages inbox, families, bookings, shop |
| Manager | Everything except settings and keys |
| Owner | Everything, always |

Privilege keys: `forms`, `enquiries`, `families`, `classes`, `billing`, `shop`, `bookings`, `social`, `reviews`, `reports`, `safeguarding`, `gdpr`, `content`, `settings`, `staff`.

Staff can install the app on a phone or laptop from **Staff app > Install the app**.

## What to confirm before launch

The public pages carry no "example", "sample" or "to confirm" notes (TutorBook asked for them to be removed), so this list is the only record. Check each item before going live:

- Address shown is 94 Leagrave Road, Luton LU4 8HZ (from Google and Trustpilot). Opening hours in `brand.js` are still a guess (`hoursPlaceholder`).
- Prices are example figures. Exam boards listed (AQA, Edexcel, OCR, WJEC Eduqas) are a guess (`examBoardsPlaceholder`).
- SATs, GCSE and A-level exam dates and holiday course dates in the demo data are placeholders.
- Tutors A to D on the Find a tutor page are sample profiles from the demo data. Replace them in Admin, Staff.
- The group timetable on the in-centre page is sample data.
- Impact figures (25,000+ hours, 1,500+ students, 1,800+ plans) are copied from the old website.
- Ratings: Google 5.0 from 254 and Trustpilot 4.0 from 4 were checked on 17 Dec 2026. The 12 reviews in `brand.js` were copied word for word on the same day.
- Privacy and safeguarding wording needs checking by TutorBook's own adviser, and the safeguarding lead needs naming.

Earlier notes:

These are placeholders, marked in `brand.js` or labelled in the app:

- Centre address, opening hours and phone number.
- Prices (all marked as example prices) and the sibling discount.
- Exam boards, exam dates and holiday course dates.
- The impact figures, copied from the current website.
- Hero video: download the background video from the current WordPress site (link in `assets/video/README.txt`) and save it as `assets/video/hero.mp4` before WordPress is switched off.
- Photos: only use photos of children whose parents have agreed. Results-day posts that show students' names or grades were left out on purpose.

## What is honest by design

- No reviews, results, qualifications or numbers are invented. Reviews only come from Google and Trustpilot, or are copied in by hand with a link.
- Reports to parents are written only from what tutors record.
- Follower projections are worked out only from numbers you enter or that come from connected accounts.
- In demo mode nothing is posted, sent or charged, and the screens say so.
- TikTok and LinkedIn do not let other apps read direct messages, so the inbox links out to them.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The single page that loads everything |
| `brand.js` | Name, colours, contact details, money rules |
| `features.json` | Every feature, by area |
| `assets/js/core.js` | Router, page transitions, icons, modals, forms |
| `assets/js/store.js` | Data layer: browser storage in demo mode, the PHP API in live mode |
| `assets/js/site.js` | Public website |
| `assets/js/app.js` | Portal shell, sign-in, notifications |
| `assets/js/portal.js` | Parent and student portal |
| `assets/js/staff.js` | Staff app and manager tools |
| `assets/js/classroom.js` | Online classroom (Daily in live mode) |
| `assets/js/whiteboard.js` | Shared whiteboard |
| `assets/js/admin.js` | Admin back office |
| `api/` | PHP API, webhooks and hourly jobs (SQLite) |
| `uploads/` | Files shared in lessons and chats. PHP cannot run here. |
| `manifest.webmanifest`, `sw.js` | Lets staff and parents install the app on a phone |

## Live chat

A Messenger-style chat panel on every public page (round book button, bottom right). It talks like a person on the front desk, answers parents' questions, suggests one next step at a time (free trial, level check, assessment, consultation, shop) and sorts every chat into a lead folder.

- Files: `assets/js/chat.js`, `assets/css/chat.css`, `assets/chat/knowledge.json` (the starting voice, facts, FAQs and offers), `api/chat.php`.
- AI: Claude Haiku 5.5 through the Anthropic API. Paste the key in Admin > Live chat > AI key and costs (owner only), or set `TB_AI_KEY` in `api/config.php`. The key never reaches the browser. There is a monthly spending limit (default $20). With no key, or over the limit, built-in replies take over, so the chat always works.
- Train it: Admin > Live chat > Train the assistant. Edit the voice, the facts, set answers to set questions, the next steps it may suggest, and the model. "Try it" opens the chat. "Back to the starting version" restores knowledge.json.
- Leads: Admin > Live chat > Chats and leads. Folders are Ready to book, Interested, Just looking, Not serious, Families and Tutor jobs, each with a score out of 100. When a ready or interested parent leaves a phone number or email, an enquiry is made in Admin > Enquiries and the team gets an email. Staff can take over a chat, and the AI stays quiet for 30 minutes after a staff reply.
- Parents can save the chat with their email to carry on later (a link is emailed to them). Marketing consent is a separate box that is never ticked for them, and it is stored with the wording and the time.
- Everything the chat shows is in the parent's language. Prices are quoted "from", and nothing in knowledge.json says otherwise. Facts that are still to be confirmed (address, hours, exact prices, exam dates) are marked inside knowledge.json, never shown to visitors. Check them before going live.
- Demo copy at smrgraphics.co.uk/tutorbook: it uses SMR's AI key through `api/ai-bridge.php`, which only exists in that copy.

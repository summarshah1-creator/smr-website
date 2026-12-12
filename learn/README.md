# SMR AI Edge: Learning Lab

Summar's private AI learning app (handover name "SMR Learn"). Lives at `/learn/` and inside SMR Admin → Learning Lab; installable on its own Home Screen. Owner only (SMR Admin PIN).

Branch `learning-lab`, not live until Summar says "push".

## Files
- `app.html` – the whole app (Watch · Feed · Playbook · This week, Settings behind the gear). Runs as a preview with `seed.json` when there's no server (`window.LL_CFG` missing).
- `index.php` – login gate, injects `window.LL_CFG`. `api.php` – owner API + bridge/widget endpoints.
- `engine.js` – explainer player: one script = beats of library components, a pure function of time, so the live app and the MP4 render match frame for frame.
- `comps.js` – scene components (`comp/*` in the manifest): kinetic-text, price-tag-battle, price-bar, takeaway-story (= metaphor), before-after, news-desk, whiteboard, comic-panel, phone-frame, end-card.
- `assets/` – the reusable library: `manifest.json` (every asset: id, type, tags, where used, licence, date), icons (`icons.js` + `icons/*.svg`), backgrounds, fonts (OFL) + `fonts.css`, palettes, sound stings, `metaphors.json`, `rules.json`. Rebuild with `python3 .github/tools/learn/build_assets.py` (keeps existing entries).
- `seed.json` – checked starter content (10 explainers, 12 cards, playbook, weekly test, stack, metaphors). Prices checked 12 Dec 2026.
- `render.html` + `.github/tools/learn/render.py` – films an explainer to MP4 (Playwright + ffmpeg) and writes a reuse log of the library assets it used.
- `demo-lib/learn.php` – server: settings, encrypted keys, spend log + cap, research strands, scoring, price verification, writer, honesty check, daily drop, notifications, TTS/music/picture hooks, bridge.

## How it runs
- `demo-admin/cron.php` (every 5 min) calls `ll_tick()`; opening the app also nudges it. Nothing happens until **Research** is on and a Claude key is saved.
- Each source strand (feeds, page diffs, Hacker News, GitHub, YouTube channels, promoted discovered sources) has its own ~12-hour clock, so adding strands never slows the others.
- Scoring: Claude Haiku. Writing: Claude Sonnet (Standard/Full) or Haiku (Lean). Prices are checked against the maker's own page (`LL_MAKER_PAGES`); anything not found there is tagged "not confirmed".
- Drop at the set time (8am default, every day incl. weekends), optional evening catch-up (score 9+ only).
- Video narration: ElevenLabs with his voice (Standard/Full), Gemini TTS on Lean. Played in sync with the live engine in the app; no server-side video encoding needed.

## Content rules (enforced by `ll_copy_problems` + `LL_BAIT`)
Honest headline first (states the point and its real value), no clickbait/urgency/hype, money figures only from verified prices or simple sums of them, estimates labelled, minor items say so, community views labelled as opinion, plain signposts ("Here's the cost"). One idea per video, 45–75 s, captions always on, works muted. Same card shapes everywhere; novelty from animation and style rotation.

## Money in it for him (commercial opportunities, owner 12 Dec)
- `LL_SMR_ASSETS` in `demo-lib/learn.php` = what Summar already has to sell with (tools, skills, products, clients, reach, aims). The scorer and writer both get it. **Keep it in step with his projects** (new product, new client type, dropped tool) or the ideas go stale.
- Scorer has a tag `opportunity` (shown as "Opportunity"); new strand `product-hunt` (Product Hunt launches RSS, cat Money).
- Writer adds `opportunity` to each card: `{idea, who, uses[], reach, first, effort low|medium|high, deadline, est}` or null when there's no honest money angle. `ll_opp_clean()` drops empty ones and forces "Estimate: " on any income figure. Shown on cards as the "Money in it for you" block, read out by Listen, and as the "Money in it" Explain style.
- Sunday "Opportunities this week": `ll_opps_week()` (ll_tick step 4b, after the drop, one writer call) joins the week's posted cards + the latest laptop social read + `LL_SMR_ASSETS` into 3-5 opportunities, saved in `learn_kv` 'opps' as `{week, items[]}` and shown in This week (Save to Playbook → group "Money ideas"). Falls back to `seed.json` "opps" (examples).

## Laptop bridge (weekly "Learning Lab socials read")
Key: Settings → Laptop bridge → Copy (stored as `bridge` in `learn_kv`). Send it as header `X-Bridge-Key` (or `?k=`).
- `GET /learn/api.php?a=queue` → `{"open":[{"id","item_id","ask","created"}]}` – things the server wants checked ("What are people who tried it saying about…").
- `POST /learn/api.php?a=inbox` with JSON:
  `{"week":"2026-50","items":[{"title","lines":[…],"tag":"model|price|capability|method|money|warning","cat":["Video"],"url","source","community","metaphor","replicate":{"biz","steps":[3]},"deadline":"YYYY-MM-DD"}],"skipped":["X: logged out"],"answers":[{"id":"<queue id>","answer":"…"}]}`
  Items show in Feed → "Socials this week", always tagged community opinion. Bait words are stripped.
- `GET /learn/api.php?a=widget&k=KEY` → today's one thing + spend (used by the Scriptable widget; Settings → Phone widget → Copy).
- Note: SiteGround's bot check can block non-browser callers; the laptop task posts from his own Chrome session (fetch from a page on smrgraphics.co.uk works), or falls back to the Drive doc.

## Keys and money
All keys are pasted by Summar in Settings and stored encrypted (`mail_encrypt`). Claude key falls back to SMR Admin's AI key; Gemini key falls back to SMR Create's. Monthly cap (default £40, presets Lean ~£10 / Standard ~£25 / Full ~£40) is Learning Lab's own; every paid call checks it first and is logged in `learn_costs` by kind (research, scripts, voice, music, pictures, video).

"""Playwright check of Nasons 'Cook with Nasons' at 390px (+ desktop): no console errors, no sideways overflow,
bottom nav visible, search / servings / add-all / chat cards / other languages / trade chat.
Run: python3 .github/tools/nasons_cook_pw.py [shots_dir]   (serves ./nasons with a plain static server)"""
import asyncio, os, socket, subprocess, sys, functools, http.server, threading
from playwright.async_api import async_playwright

ROOT = os.environ.get("NF_ROOT") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../nasons")
SHOTS = sys.argv[1] if len(sys.argv) > 1 else '/tmp/cookshots'
os.makedirs(SHOTS, exist_ok=True)
FAIL, PASS, ERRS = [], [], []

NAV = """() => { const e = document.querySelector(innerWidth < 960 ? '#tabs' : '#top'); if (!e) return 'missing';
  const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .5) return 'hidden';
  const r = e.getBoundingClientRect(); if (r.bottom > innerHeight + 1 || r.top < -1) return 'off screen'; return true; }"""
OVER = """() => { const w = document.documentElement.clientWidth; const bad = [];
  document.querySelectorAll('#view *').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.right > w + 1 || r.left < -1) && !e.closest('.chips,.ck-chatlist,.ck-filters')) bad.push((e.className || e.tagName) + ' ' + Math.round(r.right)); });
  return document.scrollingElement.scrollWidth > w + 1 ? 'page scrolls sideways ' + document.scrollingElement.scrollWidth : bad.slice(0, 4).join(' | ') || true; }"""


def ok(cond, what):
    (PASS if cond is True else FAIL).append(what if cond is True else f'{what}: {cond}')


def serve():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Q, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{port}'


async def nointro(pg):
    for _ in range(30):
        if not await pg.evaluate("!!document.getElementById('nIntro')"): return
        await pg.evaluate("document.getElementById('nIntro')&&document.getElementById('nIntro').click()"); await pg.wait_for_timeout(200)


async def page(b, base, w, h, tag):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 960, has_touch=w < 960, device_scale_factor=2)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(f'{tag} pageerror: {e}'))
    pg.on('console', lambda m: m.type == 'error' and not any(x in m.text for x in ('images.unsplash.com', 'ERR_', 'Failed to load resource', 'api.php')) and ERRS.append(f'{tag} console: {m.text}'))
    await pg.goto(base + '/retail/#/'); await pg.wait_for_timeout(700)
    await pg.evaluate("localStorage.clear(); sessionStorage.setItem('nf-intro-seen','1')"); await pg.reload(); await pg.wait_for_timeout(1200); await nointro(pg)
    await pg.keyboard.press('Escape')
    return ctx, pg


async def go(pg, hsh, wait=900):
    await pg.evaluate(f"location.hash={hsh!r}"); await pg.wait_for_timeout(wait)


async def main():
    base = serve()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx, pg = await page(b, base, 390, 844, 'phone')
        await go(pg, '#/cook')
        n = await pg.evaluate("document.querySelectorAll('.ck-card').length")
        ok(n >= 100 or f'{n} cards', 'list shows every recipe'); ok(await pg.evaluate(NAV), 'nav visible on list'); ok(await pg.evaluate(OVER), 'list fits 390px')
        await pg.screenshot(path=f'{SHOTS}/1-list.png')
        for q, want in [('chicken pilau for 6', 'chicken-pilau'), ('chiken biriyani', 'chicken-biryani'), ('بریانی ۱۲ لوگ', 'chicken-biryani')]:
            await go(pg, '#/cook?q=' + q)
            first = await pg.evaluate("(document.querySelector('.ck-card')||{}).getAttribute&&document.querySelector('.ck-card').getAttribute('href')")
            ok(bool(first and want in first) or str(first), f'search "{q}" → {want}')
        await go(pg, '#/cook?q=lamb curry')
        ok(await pg.evaluate("!!document.querySelector('.ck-note.warn')") or 'no notice', 'lamb → no-lamb notice'); await pg.screenshot(path=f'{SHOTS}/2-lamb.png')
        await go(pg, '#/cook?q=xqzv blorp')
        ok(await pg.evaluate("!!document.querySelector('.ck-ai')") or 'no AI offer', 'unknown dish → AI chef offer')
        await go(pg, '#/cook/chicken-biryani', 1100)
        ok(await pg.evaluate(NAV), 'nav visible on recipe'); ok(await pg.evaluate(OVER), 'recipe fits 390px')
        await pg.screenshot(path=f'{SHOTS}/3-recipe.png', full_page=True)
        ok(await pg.evaluate("document.querySelectorAll('.ck-steps b').length > 3 && !!document.querySelector('.ck-kitl li') && !!document.querySelector('.ck-sk svg')") or 'missing', 'method: bold times/equipment, step icons, You\u2019ll need list')
        await go(pg, '#/cook/chicken-mandi', 900)
        ok(await pg.evaluate("!!document.querySelector('.ck-hero .ck-art svg') && Math.abs(document.querySelector('.ck-hero .ck-ph').getBoundingClientRect().width / document.querySelector('.ck-hero .ck-ph').getBoundingClientRect().height - 16/9) < .05") or 'no drawn 16:9 hero', 'no clear photo → drawn dish fills the 16:9 hero')
        await go(pg, '#/cook/chicken-biryani', 900)
        await pg.click('.ck-sv[data-n="20"]'); await pg.wait_for_timeout(600)
        bt = await pg.evaluate("!!document.querySelector('.ck-cols') && document.querySelector('#view').innerText.includes('20')")
        ok(bt or 'no update', 'servings 20+ redraws')
        await pg.fill('.ck-other', '37'); await pg.press('.ck-other', 'Enter'); await pg.wait_for_timeout(600)
        ok(await pg.evaluate("location.hash.includes('n=37')") or 'hash', 'free entry 37 people')
        await pg.screenshot(path=f'{SHOTS}/4-recipe-37.png', full_page=True)
        before = await pg.evaluate("NFApp.count ? NFApp.count() : NFApp.S().basket.length")
        await pg.click('.ck-addall'); await pg.wait_for_timeout(700)
        after = await pg.evaluate("NFApp.count ? NFApp.count() : NFApp.S().basket.length")
        ok(after > before or f'{before}→{after}', 'Add all Nasons items fills the basket')
        await go(pg, '#/cook/seekh-kebab-curry?n=6', 1000)
        ok(await pg.evaluate("!!document.querySelector('.ck-left')") or 'none', 'leftovers line shown (seekh for 6)')
        # other languages: labels translated, nothing overflows
        for lg in ['ur', 'ta', 'lt', 'so']:
            await pg.evaluate(f"(()=>{{const S=NFApp.S(); S.lang={lg!r}; NFApp.save(); }})()"); await pg.reload(); await pg.wait_for_timeout(1300); await nointro(pg)
            await go(pg, '#/cook', 900)
            ok(await pg.evaluate(OVER), f'{lg} list fits');
            ttl = await pg.evaluate("(document.querySelector('.ck-h1')||{}).textContent")
            ok(ttl != 'Recipes' or 'not translated', f'{lg} title translated ({ttl})')
            await go(pg, '#/cook/chicken-karahi?n=10', 1000)
            ok(await pg.evaluate(OVER), f'{lg} recipe fits'); ok(await pg.evaluate(NAV), f'{lg} nav visible')
            await pg.screenshot(path=f'{SHOTS}/5-{lg}.png', full_page=True)
        await pg.evaluate("(()=>{const S=NFApp.S(); S.lang='en'; NFApp.save(); })()"); await pg.reload(); await pg.wait_for_timeout(1300); await nointro(pg)
        # chat
        await go(pg, '#/', 600)
        await pg.evaluate("NFChat.open()"); await pg.wait_for_timeout(900)
        for q, sel in [('I’ve got chicken and rice, what can I make?', '.ck-chatlist'), ('biryani for 10', '.ck-chat')]:
            cnt = await pg.evaluate(f"document.querySelectorAll('{sel}').length")
            inp = await pg.query_selector('.chatw input, .chatw textarea, #chatIn')
            await inp.fill(q); await inp.press('Enter'); await pg.wait_for_timeout(1600)
            ok(await pg.evaluate(f"document.querySelectorAll('{sel}').length") > cnt or 'no card', f'chat "{q}" → {sel}')
        await pg.screenshot(path=f'{SHOTS}/6-chat.png')
        await ctx.close()
        # desktop
        ctx, pg = await page(b, base, 1280, 860, 'desktop')
        await go(pg, '#/cook/chicken-shawarma?n=8', 1200); ok(await pg.evaluate(OVER), 'desktop recipe fits'); await pg.screenshot(path=f'{SHOTS}/7-desktop.png', full_page=True)
        await ctx.close()
        # trade chat
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        tp = await ctx.new_page(); tp.on('pageerror', lambda e: ERRS.append(f'trade pageerror: {e}'))
        await tp.goto(base + '/trade/'); await tp.wait_for_timeout(1500)
        has = await tp.evaluate("!!document.querySelector('#aiForm')")
        if has:
            await tp.evaluate("document.querySelector('#aiText').value='what can I make with chicken thighs'; document.querySelector('#aiForm').dispatchEvent(new Event('submit',{cancelable:true}))")
            await tp.wait_for_timeout(2500)
            ok(await tp.evaluate("document.querySelectorAll('.ck-td').length") > 0 or 'no dishes', 'trade chat "what can I make" → dishes with cost per portion')
        else:
            FAIL.append('trade chat form not found')
        await ctx.close(); await b.close()
    print('\n'.join('  ok  ' + x for x in PASS)); print('\n'.join('  FAIL ' + x for x in FAIL)); print('\n'.join('  ERR  ' + x for x in ERRS))
    print(f'\n{len(PASS)} passed, {len(FAIL)} failed, {len(ERRS)} errors · screenshots in {SHOTS}')
    sys.exit(1 if FAIL or ERRS else 0)

asyncio.run(main())

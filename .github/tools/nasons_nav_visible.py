"""Nav always visible: bottom tab bar on phones (#tabs retail, #tabbar trade) and top nav on desktop
(#dnav retail, .side trade) must be on screen after every route, sheet, chat, scroll and resize.
Run: python3 .github/tools/nasons_nav_visible.py   (NF_ROOT = folder to serve; default: nasons/)"""
import asyncio, os, socket, subprocess, sys, time, json
from playwright.async_api import async_playwright

ROOT = os.environ.get('NF_ROOT') or os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'nasons')
FAIL, PASS, ERRS = [], [], []

VIS = """(sel) => { const e = document.querySelector(sel); if (!e) return 'missing';
  const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .5) return 'hidden by css ' + cs.display + '/' + cs.visibility + '/' + cs.opacity;
  const r = e.getBoundingClientRect(); if (r.height < 30) return 'too small ' + r.height;
  if (r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1 || r.left < -1) return 'outside viewport ' + JSON.stringify([r.top, r.bottom, innerHeight]);
  const x = Math.min(innerWidth - 2, Math.max(2, r.left + r.width / 2)), y = Math.min(innerHeight - 2, Math.max(2, r.top + Math.min(r.height / 2, 26)));
  const hit = document.elementFromPoint(x, y); if (!hit || !(e.contains(hit))) return 'covered by ' + (hit ? (hit.id || hit.className || hit.tagName) : 'nothing');
  return true; }"""


def port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


async def nointro(pg):
    for _ in range(40):
        if not await pg.evaluate("!!document.getElementById('nIntro')"): return
        await pg.evaluate("document.getElementById('nIntro')&&document.getElementById('nIntro').click()"); await pg.wait_for_timeout(250)


async def expect(pg, sel, what):
    await pg.wait_for_timeout(520)
    r = await pg.evaluate(VIS, sel)
    (PASS if r is True else FAIL).append(what if r is True else f'{what}: {r}')


async def retail(b, base, w, h):
    sel = '#tabs' if w < 960 else '#top'
    tag = f'retail {w}'
    ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 960, has_touch=w < 960)
    pg = await ctx.new_page(); pg.on('pageerror', lambda e: ERRS.append(f'{tag}: {e}'))
    await pg.goto(base + '/retail/#/'); await pg.wait_for_timeout(900)
    await pg.evaluate("localStorage.clear(); sessionStorage.setItem('nf-intro-seen','1')"); await pg.reload(); await pg.wait_for_timeout(1500); await nointro(pg)
    await pg.keyboard.press('Escape')
    pid = await pg.evaluate("(NF.PRODUCTS.find(p=>!p.oos)||NF.PRODUCTS[0]).id")
    await pg.evaluate(f"NFApp.addLine('{pid}',1,NFApp.defOpts?NFApp.defOpts(NFApp.P('{pid}')):undefined,{{quiet:true}})")
    routes = ['', 'shop', 'cook', 'offers', 'orders', 'basket', 'account', 'p/' + pid, 'checkout', 'rewards', 'access', 'shop?q=chicken']
    for r in routes:
        await pg.evaluate(f"location.hash='#/{r}'"); await pg.wait_for_timeout(300)
        if r in ('rewards', 'access'):
            await pg.wait_for_timeout(500); await pg.evaluate("NFApp.closeSheet&&NFApp.closeSheet()")
        await expect(pg, sel, f'{tag} #/{r}')
        await pg.mouse.wheel(0, 2500); await expect(pg, sel, f'{tag} #/{r} scrolled')
        await pg.evaluate("document.querySelectorAll('#tabs, #dnav').length")
    # checkout steps forward + back
    await pg.evaluate("location.hash='#/checkout'"); await pg.wait_for_timeout(600)
    for i in range(3):
        btn = await pg.query_selector('#actIn .btn, #act .btn')
        if btn and await btn.is_enabled():
            try: await btn.click(timeout=1500)
            except Exception: pass
        await expect(pg, sel, f'{tag} checkout step {i + 2}')
    await pg.go_back(); await expect(pg, sel, f'{tag} checkout browser back')
    # chat open/close
    await pg.evaluate("location.hash='#/'"); await pg.wait_for_timeout(500)
    await pg.evaluate("NFChat.open()"); await pg.wait_for_timeout(600); await pg.evaluate("NFChat.close()")
    await expect(pg, sel, f'{tag} after chat close')
    # every sheet
    for js, nm in [("NFApp.accessPop()", 'language pop-up'), ("NFApp.sheet('Test', NFApp.h('p',null,'x'))", 'sheet'),
                   ("window.NasonsAuth && NasonsAuth.open && NasonsAuth.open()", 'sign-in sheet')]:
        await pg.evaluate(f"try{{{js}}}catch(e){{}}"); await pg.wait_for_timeout(550)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.evaluate("try{NFApp.closeSheet&&NFApp.closeSheet()}catch(e){}; try{window.NasonsAuth&&NasonsAuth.close&&NasonsAuth.close()}catch(e){}; document.querySelectorAll('.na-x,.na-close').forEach(b=>b.click())")
        await expect(pg, sel, f'{tag} after {nm} closed')
    # rotate / resize + keyboard close (input focus then blur)
    await pg.evaluate("location.hash='#/shop'"); await pg.wait_for_timeout(400)
    inp = await pg.query_selector('input[type=search], input')
    if inp:
        await inp.focus(); await pg.wait_for_timeout(200); await pg.evaluate("document.activeElement.blur()")
        await expect(pg, sel, f'{tag} after keyboard closes')
    if w < 960:
        await pg.set_viewport_size({'width': h, 'height': w}); await expect(pg, '#tabs' if h < 960 else '#top', f'{tag} rotated')
        await pg.set_viewport_size({'width': w, 'height': h - 110}); await expect(pg, sel, f'{tag} toolbar shown (shorter)')
        await pg.set_viewport_size({'width': w, 'height': h}); await expect(pg, sel, f'{tag} toolbar collapsed')
    await ctx.close()


async def trade(b, base, w, h):
    sel = '#tabbar' if w <= 860 else '.side'
    tag = f'trade {w}'
    ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 960, has_touch=w < 960)
    pg = await ctx.new_page(); pg.on('pageerror', lambda e: ERRS.append(f'{tag}: {e}'))
    await pg.goto(base + '/trade/#home'); await pg.wait_for_timeout(900)
    await pg.evaluate("localStorage.clear(); sessionStorage.setItem('nf-intro-seen','1')"); await pg.reload(); await pg.wait_for_timeout(1500); await nointro(pg)
    for r in ['home', 'order', 'deliveries', 'invoices', 'prices', 'profit', 'guides', 'check', 'more']:
        await pg.evaluate(f"location.hash='#{r}'"); await pg.wait_for_timeout(300)
        await expect(pg, sel, f'{tag} #{r}')
        await pg.mouse.wheel(0, 2500); await expect(pg, sel, f'{tag} #{r} scrolled')
    await pg.evaluate("location.hash='#order'"); await pg.wait_for_timeout(500)
    for a in ['place', 'switcher', 'a11y', 'apply', 'signin']:
        await pg.evaluate(f"(()=>{{const b=document.createElement('button');b.dataset.act='{a}';b.style.display='none';document.body.append(b);b.click();b.remove()}})()")
        await pg.wait_for_timeout(600)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelectorAll('#sheet.on .shx, .na-x, .na-close').forEach(b=>b.click()); document.getElementById('scrim')&&document.getElementById('scrim').click()")
        await expect(pg, sel, f'{tag} after {a} sheet closed')
    await pg.evaluate("document.querySelector('#aiFab').click()"); await pg.wait_for_timeout(500)
    await pg.evaluate("document.querySelector('[data-act=aiClose]').click()")
    await expect(pg, sel, f'{tag} after assistant closed')
    if w <= 860:
        await pg.set_viewport_size({'width': w, 'height': h - 110}); await expect(pg, sel, f'{tag} toolbar shown')
    await ctx.close()


async def landing(b, base, w, h):
    ctx = await b.new_context(viewport={'width': w, 'height': h})
    pg = await ctx.new_page(); pg.on('pageerror', lambda e: ERRS.append(f'landing {w}: {e}'))
    await pg.goto(base + '/?intro=0'); await pg.wait_for_timeout(800)
    await pg.evaluate("sessionStorage.setItem('nf-intro-seen','1')"); await pg.reload(); await pg.wait_for_timeout(900); await nointro(pg)
    r = await pg.evaluate("[...document.querySelectorAll('a[href*=retail],a[href*=trade]')].filter(a=>{const r=a.getBoundingClientRect();return r.width>0&&r.bottom<=innerHeight*2}).length")
    (PASS if r >= 2 else FAIL).append(f'landing {w}: retail + trade links reachable' + ('' if r >= 2 else f' (found {r})'))
    await ctx.close()


async def main():
    p = port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(p), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(.8); base = f'http://127.0.0.1:{p}'
    try:
        async with async_playwright() as pw:
            b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
            for w, h in [(390, 844), (1280, 860)]:
                await retail(b, base, w, h); await trade(b, base, w, h); await landing(b, base, w, h)
            await b.close()
    finally:
        srv.terminate()
    print(f'nav visible: {len(PASS)} pass, {len(FAIL)} fail, {len(ERRS)} page errors')
    for f in FAIL: print('FAIL', f)
    for e in ERRS[:20]: print('ERR', e)
    sys.exit(1 if FAIL or ERRS else 0)

asyncio.run(main())

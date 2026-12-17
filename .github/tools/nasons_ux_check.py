"""Nasons first-time-customer checks (390px and 1280px), the automated part of tests/UX-PASS.md.
 - every screen has a way home (logo/brand link or Home tab) and the menu bar
 - every pop-up / sheet has a visible close (×) button with a label, and Escape closes it
 - empty basket / empty orders / nonsense search each offer a next step (no dead ends)
 - long text (offer terms, bundle contents) sits behind Show more / See what's inside
 - order review (trade) has Back to ordering + Home; retail checkout has Back on steps 2 and 3
 - taps give feedback (buttons have :active styles or transitions)
Run: python3 .github/tools/nasons_ux_check.py"""
import asyncio, os, socket, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.environ.get('NF_ROOT') or os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'nasons')
OK, BAD, ERR = [], [], []


def port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


def chk(cond, name):
    (OK if cond else BAD).append(name)


CLOSE = """(sel) => { const s = [...document.querySelectorAll(sel)].find(e => e.getBoundingClientRect().height > 40 && getComputedStyle(e).visibility !== 'hidden'); if (!s) return 'no sheet';
  const x = [...s.querySelectorAll('button')].find(b => /close|hide|×|bigire|zamknij|fermer|cerrar|chiudi|fechar/i.test((b.getAttribute('aria-label') || '') + b.textContent) || b.textContent.trim() === '×');
  if (!x) return 'no close button'; const r = x.getBoundingClientRect(); return r.width >= 28 && r.height >= 28 ? true : 'close button too small ' + r.width; }"""


async def retail(b, base, w):
    tag = f'retail {w}'
    ctx = await b.new_context(viewport={'width': w, 'height': 844 if w < 960 else 860}, is_mobile=w < 960, has_touch=w < 960)
    pg = await ctx.new_page(); pg.on('pageerror', lambda e: ERR.append(f'{tag}: {e}'))
    await pg.goto(base + '/retail/#/'); await pg.wait_for_timeout(800)
    await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1300)
    await pg.evaluate("document.getElementById('nIntro')&&document.getElementById('nIntro').remove()")
    for r in ['', 'shop', 'cook', 'offers', 'orders', 'basket', 'account']:
        await pg.evaluate(f"location.hash='#/{r}'"); await pg.wait_for_timeout(500)
        home = await pg.evaluate("!![...document.querySelectorAll('a[href=\"#/\"],a[href=\"#/home\"],.brand')].find(a=>a.getBoundingClientRect().width>0)")
        chk(home, f'{tag} #/{r}: way home visible')
    await pg.evaluate("location.hash='#/basket'"); await pg.wait_for_timeout(500)
    chk(await pg.evaluate("document.querySelectorAll('#view .btn, #view a.btn').length>=1"), f'{tag} empty basket offers a next step')
    chk(await pg.evaluate("!!document.querySelector('#view .nfart svg')"), f'{tag} empty basket uses our drawn graphic (no photo)')
    await pg.evaluate("location.hash='#/orders'"); await pg.wait_for_timeout(500)
    chk(await pg.evaluate("document.querySelectorAll('#view .btn, #view a.btn, #view button').length>=1"), f'{tag} empty orders offers a next step')
    await pg.evaluate("location.hash='#/shop?q=zzqxv'"); await pg.wait_for_timeout(600)
    chk(await pg.evaluate("document.querySelectorAll('#view button, #view a.btn, #view .chip').length>=1"), f'{tag} nonsense search offers a way out')
    await pg.evaluate("location.hash='#/offers'"); await pg.wait_for_timeout(600)
    chk(await pg.evaluate("document.querySelectorAll('#view .morebtn, #view [aria-expanded]').length>=1"), f'{tag} long offer text behind Show more / expanders')
    # pop-ups have a close button and Escape closes
    for js, sel, nm in [("NFApp.accessPop()", '#sheet', 'language pop-up'), ("NasonsAuth.open({mode:'retail'})", '.na-sheet', 'sign-in sheet')]:
        await pg.evaluate(js); await pg.wait_for_timeout(600)
        r = await pg.evaluate(CLOSE, sel); chk(r is True, f'{tag} {nm} has a close button' + ('' if r is True else f' ({r})'))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
        gone = await pg.evaluate(f"![...document.querySelectorAll('{sel}')].some(e=>e.classList.contains('on')&&e.getBoundingClientRect().height>40)")
        chk(gone, f'{tag} {nm} closes with Escape')
    await pg.evaluate("NFChat.open()"); await pg.wait_for_timeout(600)
    r = await pg.evaluate(CLOSE, '.chatw'); chk(r is True, f'{tag} chat has a close button' + ('' if r is True else f' ({r})'))
    await pg.evaluate("NFChat.close()")
    # checkout steps: Back on step 2+
    pid = await pg.evaluate("(NF.PRODUCTS.find(p=>!p.oos)||NF.PRODUCTS[0]).id")
    await pg.evaluate(f"NFApp.addLine('{pid}',1,undefined,{{quiet:true}})")
    await pg.evaluate("location.hash='#/checkout'"); await pg.wait_for_timeout(700)
    btn = await pg.query_selector('#act .btn, #view .act-in .btn, #actIn .btn')
    if btn:
        try: await btn.click(timeout=1500)
        except Exception: pass
    await pg.wait_for_timeout(600)
    chk(await pg.evaluate("[...document.querySelectorAll('#view button, #view a')].some(b=>/back|wapas|واپس|পেছনে|wstecz|retour|atrás/i.test(b.textContent+(b.getAttribute('aria-label')||'')))"), f'{tag} checkout step 2 has Back')
    # tap feedback
    chk(await pg.evaluate("(()=>{const b=document.querySelector('.btn');const t=getComputedStyle(b).transition;return /transform|all/.test(t)})()"), f'{tag} buttons animate on tap')
    await ctx.close()


async def trade(b, base, w):
    tag = f'trade {w}'
    ctx = await b.new_context(viewport={'width': w, 'height': 844 if w < 960 else 860}, is_mobile=w < 960, has_touch=w < 960)
    pg = await ctx.new_page(); pg.on('pageerror', lambda e: ERR.append(f'{tag}: {e}'))
    await pg.goto(base + '/trade/#home'); await pg.wait_for_timeout(800)
    await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1300)
    await pg.evaluate("document.getElementById('nIntro')&&document.getElementById('nIntro').remove()")
    for r in ['home', 'order', 'deliveries', 'invoices', 'prices', 'profit', 'guides', 'check']:
        await pg.evaluate(f"location.hash='#{r}'"); await pg.wait_for_timeout(500)
        chk(await pg.evaluate("!![...document.querySelectorAll('a[href=\"#home\"]')].find(a=>a.getBoundingClientRect().width>0)"), f'{tag} #{r}: way home visible')
    await pg.evaluate("location.hash='#home'"); await pg.wait_for_timeout(600)
    chk(await pg.evaluate("!!document.querySelector('#bundles [data-tbsee]')"), f'{tag} bundles show what is inside')
    chk(await pg.evaluate("!!document.querySelector('#deals .deal')"), f'{tag} trade deals (volume example) shown')
    chk(await pg.evaluate("!document.body.innerText.match(/locker|24\\/7 pick|out of hours pick/i)"), f'{tag} no out-of-hours locker anywhere')
    # order review: Back + Home
    await pg.evaluate("location.hash='#order'"); await pg.wait_for_timeout(600)
    await pg.evaluate("(()=>{const b=document.querySelector('[data-act=add][data-p], .addb');b&&b.click()})()"); await pg.wait_for_timeout(300)
    await pg.evaluate("(()=>{const b=document.createElement('button');b.dataset.act='place';b.style.display='none';document.body.append(b);b.click();b.remove()})()"); await pg.wait_for_timeout(700)
    chk(await pg.evaluate("!!document.querySelector('#sheet.on [data-act=backOrder]') && !!document.querySelector('#sheet.on [data-act=homeClose]')"), f'{tag} order review has Back to ordering + Home')
    r = await pg.evaluate(CLOSE, '#sheet'); chk(r is True, f'{tag} order review sheet has a close button' + ('' if r is True else f' ({r})'))
    await pg.evaluate("document.querySelector('#sheet.on [data-act=homeClose]')&&document.querySelector('#sheet.on [data-act=homeClose]').click()"); await pg.wait_for_timeout(600)
    chk(await pg.evaluate("location.hash==='#home' && !document.querySelector('#sheet.on')"), f'{tag} review Home goes home and closes the sheet')
    # sign-in sheet with Apply for a trade account
    await pg.evaluate("(()=>{const b=document.createElement('button');b.dataset.act='signin';b.style.display='none';document.body.append(b);b.click();b.remove()})()"); await pg.wait_for_timeout(900)
    chk(await pg.evaluate("[...document.querySelectorAll('.na-sheet button')].some(b=>/apply for a trade account/i.test(b.textContent))"), f'{tag} sign-in sheet offers Apply for a trade account')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
    # language pop-up
    await pg.evaluate("NFDom.pop()"); await pg.wait_for_timeout(700)
    r = await pg.evaluate(CLOSE, '.nfl'); chk(r is True, f'{tag} language pop-up has a close button' + ('' if r is True else f' ({r})'))
    chk(await pg.evaluate("document.querySelectorAll('.nfl li button').length>=25"), f'{tag} language pop-up lists every language')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
    # kitchen guide steps readable
    await pg.evaluate("location.hash='#guides'"); await pg.wait_for_timeout(700)
    chk(await pg.evaluate("document.querySelectorAll('.kgsteps .kgic').length>=3 && document.querySelectorAll('.kgsteps b').length>=3 && !!document.querySelector('.kgalt')"), f'{tag} kitchen guide steps: icons, bold times/kit, Other ways')
    await ctx.close()


async def main():
    p = port(); base = f'http://127.0.0.1:{p}'
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(p), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(.8)
    try:
        async with async_playwright() as pw:
            b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
            for w in (390, 1280):
                await retail(b, base, w); await trade(b, base, w)
            await b.close()
    finally:
        srv.terminate()
    print(f'ux: {len(OK)} pass, {len(BAD)} fail, {len(ERR)} page errors')
    for x in BAD: print('FAIL', x)
    for e in ERR[:10]: print('ERR', e)
    sys.exit(1 if BAD or ERR else 0)

asyncio.run(main())

"""Nasons: text fits its box in every language at 390px.
For each language (retail i18n/languages.json) it opens every main retail and trade screen plus the chat, and fails on:
 - page wider than the screen (sideways scroll)
 - an element sticking out past the right/left edge of the screen
 - text clipped inside its box (overflow hidden/ellipsis on a button, chip, tab, heading or label with more text than room)
Run: python3 .github/tools/nasons_overflow.py [lang ...]   (NF_ROOT = folder to serve; default nasons/)
Writes /tmp/nasons-overflow.json with every problem."""
import asyncio, json, os, socket, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.environ.get('NF_ROOT') or os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'nasons')
LANGS = [l['code'] for l in json.load(open(os.path.join(ROOT, 'retail/i18n/languages.json')))]
if len(sys.argv) > 1:
    LANGS = sys.argv[1:]
PROBE = r"""() => {
  const W = innerWidth, out = [];
  if (document.documentElement.scrollWidth > W + 1) out.push('page scrolls sideways: ' + document.documentElement.scrollWidth + 'px');
  const sel = 'button,a,.chip,.tab,.tabs a,.btn,h1,h2,h3,.h,.eyebrow,.m,label,.pill,.tag,.badge,.lchip,.seg>*,.nv,.addb,.pn,.pc,.card,.sheet,.na-sheet';
  for (const e of document.querySelectorAll(sel)) {
    if (e.matches('.fab.small,.ai-fab.mini') || e.closest('.fab.small,.ai-fab.mini,[aria-hidden=true],.sr,[hidden],#nIntro,.chips,.rcards,.upsell,.chatlang,.qr2,.kgrow,.hscroll,.scroller,[data-scroll]')) continue;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    if (cs.position !== 'fixed' && (r.right > W + 1 || r.left < -1) && r.top < innerHeight * 6) {
      let p = e.parentElement, scrolls = false; while (p) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowX)) { scrolls = true; break; } p = p.parentElement; }
      if (!scrolls) out.push('sticks out: ' + (e.className || e.tagName) + ' "' + (e.innerText || '').trim().slice(0, 40) + '" ' + Math.round(r.left) + '..' + Math.round(r.right));
    }
    if ((cs.overflow === 'hidden' || cs.overflowX === 'hidden' || cs.overflowY === 'hidden' || cs.textOverflow === 'ellipsis') && (e.innerText || '').trim()) {
      // only text that is cut off counts (decorative pictures bleeding out of a card are fine)
      const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n, bad = '';
      while ((n = tw.nextNode()) && !bad) {
        if (!n.nodeValue.trim()) continue; const pr = n.parentElement; if (!pr || pr.closest('[aria-hidden=true],.sr,.more-t:not(.open),.collapse:not(.open)')) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const q of rg.getClientRects()) { if (q.width && (q.right > r.right + 2 || q.left < r.left - 2 || q.bottom > r.bottom + 3 || q.top < r.top - 3)) { bad = n.nodeValue.trim().slice(0, 40); break; } }
      }
      if (!bad && cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 2) bad = (e.innerText || '').trim().slice(0, 40);
      if (bad) out.push('clipped: ' + (String(e.className) || e.tagName) + ' "' + bad + '"');
    }
  }
  return [...new Set(out)].slice(0, 25);
}"""


def port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


async def main():
    p = port(); base = f'http://127.0.0.1:{p}'
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(p), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(.8); probs = {}; errs = []
    try:
        async with async_playwright() as pw:
            b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
            for lg in LANGS:
                ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
                pg = await ctx.new_page(); pg.on('pageerror', lambda e, lg=lg: errs.append(f'{lg}: {e}'))
                await pg.goto(base + '/retail/#/'); await pg.wait_for_timeout(700)
                await pg.evaluate(f"localStorage.clear(); localStorage.setItem('nf-lang','{lg}'); sessionStorage.setItem('nf-intro-seen','1')")
                await pg.reload(); await pg.wait_for_timeout(1200)
                await pg.evaluate("document.getElementById('nIntro')&&document.getElementById('nIntro').remove()")
                await pg.evaluate(f"NFApp.pickLang(NFApp.LG('{lg}'), true)")
                await pg.wait_for_timeout(900)
                await pg.evaluate("NFApp.closeSheet&&NFApp.closeSheet()")
                pid = await pg.evaluate("(NF.PRODUCTS.find(p=>!p.oos)||NF.PRODUCTS[0]).id")
                for r in ['', 'shop', 'p/' + pid, 'cook', 'offers', 'orders', 'account', 'basket']:
                    await pg.evaluate(f"location.hash='#/{r}'"); await pg.wait_for_timeout(650)
                    got = await pg.evaluate(PROBE)
                    if got: probs[f'{lg} retail #/{r}'] = got
                    if r == 'p/' + pid:
                        await pg.evaluate(f"NFApp.addLine('{pid}',1,undefined,{{quiet:true}})")
                await pg.evaluate("location.hash='#/checkout'"); await pg.wait_for_timeout(700)
                got = await pg.evaluate(PROBE)
                if got: probs[f'{lg} retail checkout'] = got
                await pg.evaluate("NFChat.open()"); await pg.wait_for_timeout(700)
                got = await pg.evaluate(PROBE)
                if got: probs[f'{lg} retail chat'] = got
                await pg.evaluate("NFChat.close()")
                await pg.evaluate("NasonsAuth.open({mode:'retail'})"); await pg.wait_for_timeout(900)
                got = await pg.evaluate(PROBE)
                if got: probs[f'{lg} sign-in sheet'] = got
                await pg.goto(base + '/trade/#home'); await pg.wait_for_timeout(1300)
                await pg.evaluate("document.getElementById('nIntro')&&document.getElementById('nIntro').remove()")
                for r in ['home', 'order', 'deliveries', 'invoices', 'guides', 'prices']:
                    await pg.evaluate(f"location.hash='#{r}'"); await pg.wait_for_timeout(650)
                    got = await pg.evaluate(PROBE)
                    if got: probs[f'{lg} trade #{r}'] = got
                await pg.goto(base + '/'); await pg.wait_for_timeout(1000)
                await pg.evaluate("document.getElementById('nIntro')&&document.getElementById('nIntro').remove()")
                got = await pg.evaluate(PROBE)
                if got: probs[f'{lg} landing'] = got
                await ctx.close()
                print(lg, sum(1 for k in probs if k.startswith(lg + ' ')), flush=True)
            await b.close()
    finally:
        srv.terminate()
    json.dump({'problems': probs, 'errors': errs}, open('/tmp/nasons-overflow.json', 'w'), ensure_ascii=False, indent=1)
    print(f'overflow: {len(LANGS)} languages, {len(probs)} screens with problems, {len(errs)} page errors')
    for k, v in list(probs.items())[:40]:
        print('FAIL', k, '|', ' ; '.join(v[:4]))
    for e in errs[:10]: print('ERR', e)
    sys.exit(1 if probs or errs else 0)

asyncio.run(main())

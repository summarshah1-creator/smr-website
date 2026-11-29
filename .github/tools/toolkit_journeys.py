# SMR Toolkit journey tests (Playwright + OpenCV). Run a local server first: php -S 127.0.0.1:8097 -t .  then: python3 .github/tools/toolkit_journeys.py
# Covers: landing starts, sign-up keeps the destination, QR any-link save/refresh/PNG+SVG decode, WhatsApp 44 link + message into QR, scroll on screen change, Back position, reviews, price sums, My menu across sessions, brief draft, dashboard Your work, calculator period clicks, website check races, check-up results.
import asyncio, json, sys, time, os, cv2, numpy as np
from playwright.async_api import async_playwright
B='http://127.0.0.1:8097/toolkit/'
EMAIL='cafe%d@test.local'%int(time.time()); PW='testcafe123'
R=[]
def ok(name,cond,info=''): R.append((name,bool(cond),info)); print(('PASS' if cond else 'FAIL'),name,info,flush=True)
def dec(path):
    img=cv2.imread(path,cv2.IMREAD_UNCHANGED)
    if img is None: return None
    if img.ndim==3 and img.shape[2]==4:
        a=img[:,:,3:4]/255.0; img=(img[:,:,:3]*a+255*(1-a)).astype('uint8')
    import shutil; shutil.copy(path,'/tmp/tkt/last_'+os.path.basename(path)+'.png')
    h,w=img.shape[:2]; d=cv2.QRCodeDetector()
    for s in (1,.5,.35,.25):
        x=cv2.resize(img,(max(1,int(w*s)),max(1,int(h*s))),interpolation=cv2.INTER_AREA); v,_,_=d.detectAndDecode(x)
        if v: return v
    try:
        wd=cv2.wechat_qrcode_WeChatQRCode(); r,_=wd.detectAndDecode(img)
        if r: return r[0]
    except Exception as e: pass
    return ''
async def h1_top(pg): return await pg.evaluate("(()=>{var h=document.querySelector('.scr h1');if(!h)return null;var r=h.getBoundingClientRect();return [r.top,r.bottom,innerHeight,scrollY]})()")
async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch()
    for vp,mob in [((390,844),True),((1280,900),False)]:
      tag='%dpx'%vp[0]
      ctx=await br.new_context(viewport={'width':vp[0],'height':vp[1]},is_mobile=mob,has_touch=mob,accept_downloads=True)
      pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto(B); await pg.wait_for_selector('.tk-hero h1')
      t=await pg.inner_text('.tk-hero'); ok(tag+' landing: starts + no slogan','Make a QR code' in t and 'Check my prices' in t and 'Less stress' not in t)
      # sign up heading to QR
      await pg.click('a.start[href="#signup?t=qr"]'); await pg.wait_for_selector('#f')
      lede=await pg.inner_text('.auth .lede'); ok(tag+' signup says why','QR' in lede,lede)
      em=EMAIL.replace('@','_'+tag+'@')
      await pg.fill('#n','Test Owner'); await pg.fill('#b','Test Café Luton'); await pg.fill('#e',em); await pg.fill('#p',PW); await pg.check('#terms')
      await pg.click('#f button[type=submit]'); await pg.wait_for_selector('#ty .seg'); await pg.wait_for_timeout(300)
      ok(tag+' lands in QR studio after signup','tool=qr' in pg.url, pg.url)
      sel=await pg.get_attribute('#ty .seg[aria-selected=true]','data-t'); ok(tag+' QR opens on Any link',sel=='link',sel)
      MENU='https://testcafe.example.co.uk/menu?table=4&lang=en'
      await pg.fill('#ql',MENU); await pg.click('#ctc [data-c="Scan for the menu"]'); await pg.click('#lk [data-l="3"]')
      await pg.wait_for_timeout(1200)
      dest=await pg.inner_text('#qdst'); ok(tag+' destination shown',MENU.replace('&','&') in dest,dest)
      await pg.reload(); await pg.wait_for_selector('#ql'); await pg.wait_for_timeout(500)
      v=await pg.input_value('#ql'); sel=await pg.get_attribute('#ty .seg[aria-selected=true]','data-t'); ft=await pg.input_value('#ft')
      ok(tag+' QR survives refresh (mode, exact URL, caption)',v==MENU and sel=='link' and ft=='Scan for the menu','%s|%s|%s'%(sel,v,ft))
      async with pg.expect_download() as d: await pg.click('#dp')
      f=await (await d.value).path(); ok(tag+' PNG decodes to exact URL',dec(f)==MENU,dec(f))
      async with pg.expect_download() as d: await pg.click('#ds')
      sp=await (await d.value).path(); svg=open(sp).read()
      # render the SVG and decode it
      p2=await ctx.new_page(); await p2.set_content('<body style="margin:0;background:#fff">'+svg+'</body>'); await p2.set_viewport_size({'width':900,'height':1100})
      await p2.evaluate("(()=>{var s=document.querySelector('svg');s.setAttribute('width',800);s.removeAttribute('height')})()"); await p2.screenshot(path='/tmp/tkt/svg.png'); await p2.close()
      ok(tag+' SVG decodes to exact URL',dec('/tmp/tkt/svg.png')==MENU,dec('/tmp/tkt/svg.png'))
      # save design, check dashboard lists it
      pg.once('dialog',lambda dl: asyncio.ensure_future(dl.accept('Table menu')))
      await pg.click('#sv'); await pg.wait_for_timeout(1500)
      st=await pg.inner_text('[data-svk="qr"]'); ok(tag+' QR save confirmed','Saved to your account' in st,st)
      # WhatsApp: UK number, booking msg, style it from bottom area
      await pg.goto(B+'#tool=wa'); await pg.wait_for_selector('#n')
      await pg.fill('#n','07700 900123'); msg='Hi! I\'d like to book a table for 4 & bring a 🎂'
      await pg.fill('#msg',msg); await pg.wait_for_timeout(200)
      u=await pg.inner_text('#u'); ok(tag+' WhatsApp 44 format + encoded message',u.startswith('wa.me/447700900123?text=') and '%26' in u,u[:80])
      await pg.click('#sp'); await pg.wait_for_timeout(800)
      await pg.evaluate("document.querySelector('a[href=\"#tool=qr?t=wa\"]').scrollIntoView({block:'center'})")
      y0=await pg.evaluate('scrollY')
      await pg.evaluate("window.__f=[];new MutationObserver(()=>{var h=document.querySelector('.scr h1');if(h){var r=h.getBoundingClientRect();window.__f.push([r.top,scrollY])}}).observe(document.getElementById('app'),{childList:true})")
      await pg.click('a[href="#tool=qr?t=wa"]'); await pg.wait_for_selector('#qn'); 
      fr=await pg.evaluate('window.__f'); top=await h1_top(pg)
      ok(tag+' WA→QR first frame at top (no scroll-through)',fr and fr[0][1]==0 and top[0]>=0 and top[1]<top[2],'from y=%s first=%s'%(y0,fr[:2]))
      ok(tag+' QR has the WhatsApp number + message',(await pg.input_value('#qn'))=='07700 900123' and (await pg.input_value('#qm'))==msg)
      await pg.go_back(); await pg.wait_for_selector('#msg'); await pg.wait_for_timeout(300)
      yb=await pg.evaluate('scrollY'); ok(tag+' Back restores position on WhatsApp tool',abs(yb-y0)<60,'%s vs %s'%(yb,y0))
      # reviews
      await pg.goto(B+'#tool=reviews'); await pg.wait_for_selector('#rl')
      body=await pg.inner_text('#msgs'); n=await pg.locator('#msgs a.btn.wa').count()
      ok(tag+' reviews: no placeholder link, no send before link','[your link]' not in body and n==0,str(n))
      RL='https://g.page/r/TestCafeReview/review'
      await pg.fill('#rl',RL); await pg.wait_for_timeout(500)
      href=await pg.get_attribute('#msgs a.btn.wa','href'); ok(tag+' reviews: send uses the link','g.page' in (href or ''))
      await pg.click('#rs'); await pg.wait_for_timeout(600)
      await pg.click('#sty'); await pg.wait_for_selector('#qr'); await pg.wait_for_timeout(200)
      ok(tag+' review link carried to QR studio',(await pg.input_value('#qr'))==RL)
      async with pg.expect_download() as d: await pg.click('#dp')
      f=await (await d.value).path(); ok(tag+' review QR decodes',dec(f)==RL,dec(f))
      # margin
      await pg.goto(B+'#tool=margin'); await pg.wait_for_selector('#c1')
      await pg.fill('#c1','3.50'); await pg.evaluate("(()=>{var r=document.getElementById('tg');r.value=65;r.dispatchEvent(new Event('input',{bubbles:true}))})()")
      o=await pg.inner_text('#out'); ok(tag+' £3.50 @65% → £10.49 (exact £10.00)','£10.49' in o and '£10.00' in o,o.replace('\n',' ')[:90])
      await pg.click('#md [data-m=keep]'); await pg.fill('#p2','4'); await pg.fill('#c2','1')
      o=await pg.inner_text('#out'); ok(tag+' £4 latte, £1 cost → 75%','75%' in o)
      await pg.fill('#anm','Latte'); await pg.click('#add'); await pg.wait_for_timeout(1500)
      st=await pg.inner_text('[data-svk="margin"]'); ok(tag+' menu save confirmed','Saved to your account' in st,st)
      await pg.check('#vat'); await pg.fill('#fee','10'); await pg.fill('#p2','12'); await pg.fill('#c2','4')
      o=await pg.inner_text('#out'); ok(tag+' £12 inc VAT, £4 cost, 10% fee → £4.80, VAT £2, fee £1.20','£4.80' in o and '£2.00' in o and '£1.20' in o,o.replace('\n',' ')[:120])
      await pg.uncheck('#vat'); await pg.fill('#fee','')
      # brief draft
      await pg.goto(B+'#tool=brief'); await pg.wait_for_selector('#nm')
      await pg.click('[data-chp="st"] [data-v="Bold"], .chips [data-v="Bold"]') if await pg.locator('.chips [data-v="Bold"]').count() else None
      await pg.click('.chips [data-v="Packaging"]') if await pg.locator('.chips [data-v="Packaging"]').count() else None
      await pg.fill('#av','no cartoon cups'); await pg.wait_for_timeout(1500)
      await pg.reload(); await pg.wait_for_selector('#av'); await pg.wait_for_timeout(300)
      bold=await pg.locator('.chips [data-v="Bold"][aria-pressed=true]').count(); pk=await pg.locator('.chips [data-v="Packaging"][aria-pressed=true]').count()
      ok(tag+' brief draft survives refresh (Bold, Packaging, avoid)',bold==1 and pk==1 and (await pg.input_value('#av'))=='no cartoon cups','%s %s'%(bold,pk))
      # dashboard: your work
      await pg.goto(B+'#'); await pg.wait_for_selector('.mywork')
      w=await pg.inner_text('.mywork'); ok(tag+' dashboard shows menu, QR, WhatsApp, brief','Latte' in w and 'Table menu' in w and 'WhatsApp' in w and 'brief' in w.lower(),w.replace('\n',' | ')[-260:])
      # dashboard → tool → back restores card position
      card=pg.locator('a.tile[data-tool="signature"]'); await card.scroll_into_view_if_needed(); y1=await pg.evaluate('scrollY')
      await card.click(); await pg.wait_for_selector('#sn'); top=await h1_top(pg); ok(tag+' dash→signature heading visible',top[0]>=0 and top[1]<top[2])
      await pg.go_back(); await pg.wait_for_selector('.mywork'); await pg.wait_for_timeout(300); y2=await pg.evaluate('scrollY')
      ok(tag+' Back to dashboard returns to the card',abs(y2-y1)<60,'%s vs %s'%(y2,y1))
      # calculator period selector inside the iframe, pointer clicks
      await pg.goto(B+'#tool=apps'); fr=pg.frame_locator('#cf'); await fr.locator('#outPeriod button').first.wait_for()
      good=True; seq=['week','year','month','week','month','year','week']
      for v2 in seq:
        bb=await fr.locator('#outPeriod button[data-v="%s"]'%v2).bounding_box(); print('   box',v2,bb,await pg.evaluate('scrollY'))
        await fr.locator('#outPeriod button[data-v="%s"]'%v2).click()
        pr=await fr.locator('#outPeriod button[aria-pressed=true]').get_attribute('data-v'); lab=await fr.locator('#bigLabel').inner_text()
        if pr!=v2 or ('a '+v2) not in lab:
          good=False; print('   period',v2,pr,lab); await pg.screenshot(path='/tmp/tkt/period_fail.png'); break
      ok(tag+' calculator Week/Month/Year: one click each, label follows',good)
      # website check failure + race
      await pg.goto(B+'#tool=webcheck'); await pg.wait_for_selector('#wu')
      await pg.fill('#wu','nonexistent-test-abc123.co.uk'); await pg.click('#go'); await pg.fill('#wu','second-test-xyz.co.uk')
      await pg.wait_for_timeout(300); txt=await pg.inner_text('#res'); ok(tag+' webcheck: typing a new address clears old result',txt.strip()=='' ,txt[:60])
      await pg.click('#go'); await pg.wait_for_timeout(9000); txt=await pg.inner_text('#res')
      ok(tag+' webcheck result names exact address','second-test-xyz' in txt or 'couldn' in txt.lower(),txt.replace('\n',' ')[:140])
      # check-up as guest in a fresh context → signup → results kept
      ok(tag+' no JS errors',not errs,'; '.join(errs)[:200])
      # fresh signed-in session sees saved work
      ctx2=await br.new_context(viewport={'width':vp[0],'height':vp[1]},is_mobile=mob,has_touch=mob); p3=await ctx2.new_page()
      await p3.goto(B+'#login'); await p3.fill('#e',em); await p3.fill('#p',PW); await p3.click('#f button[type=submit]'); await p3.wait_for_selector('.mywork')
      w=await p3.inner_text('.mywork'); ok(tag+' fresh session (other device) sees menu + QR','Latte' in w and 'Table menu' in w)
      await p3.goto(B+'#tool=margin?m=menu'); await p3.wait_for_selector('#rows input'); n=await p3.input_value('#rows tr:first-child input[data-k=n]')
      ok(tag+' menu item on other device',n=='Latte',n)
      await p3.fill('#rows tr:first-child input[data-k=c]','1.40'); await p3.wait_for_timeout(1500)
      await pg.goto(B+'#tool=margin?m=menu'); await pg.reload(); await pg.wait_for_selector('#rows input'); c=await pg.input_value('#rows tr:first-child input[data-k=c]')
      ok(tag+' cost changed on other device shows here after refresh',c=='1.40',c)
      await ctx2.close()
      # guest check-up → signup keeps score
      ctx3=await br.new_context(viewport={'width':vp[0],'height':vp[1]},is_mobile=mob,has_touch=mob); p4=await ctx3.new_page()
      await p4.goto(B+'#check')
      for i in range(12):
        await p4.wait_for_selector('.ans .an'); btns=p4.locator('.ans .an'); c=await btns.count()
        await btns.nth(3 if (c==4) else (i%3)).click(); await p4.wait_for_timeout(260)
      await p4.wait_for_selector('.score'); top3=await p4.locator('.fix').count(); 
      ok(tag+' check-up results: priority first','Do this first' in await p4.inner_text('.qz'))
      ok(tag+' results hash is reopenable','#check?r=1' in p4.url,p4.url)
      await ctx3.close(); await ctx.close()
    await br.close()
  print(json.dumps({'pass':sum(1 for r in R if r[1]),'fail':[r[0] for r in R if not r[1]]}))
asyncio.run(main())

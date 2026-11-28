from playwright.sync_api import sync_playwright
GF=open('/tmp/apps/gf/gf.css').read()
U='http://localhost:8790/smash-n-wings/app/index.html'
with sync_playwright() as p:
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':1440,'height':820},device_scale_factor=2)
    c.route('**/fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body=GF))
    pg=c.new_page();pg.goto(U);pg.wait_for_timeout(4500)
    pg.evaluate("W.enter();document.getElementById('web').style.setProperty('display','block','important');document.querySelectorAll('.stage,.switch,.wdemo,.webpill').forEach(e=>e.style.setProperty('display','none','important'))");pg.wait_for_timeout(2500)

    import base64
    def du(f,t):return 'data:image/'+t+';base64,'+base64.b64encode(open(f,'rb').read()).decode()
    pg.evaluate("""([m,fr,cl])=>{const ill=document.querySelector('#web .wart-ill');ill.innerHTML='<img src="'+m+'" style="width:74%;height:auto;filter:drop-shadow(0 30px 36px rgba(0,0,0,.55))">';
      const ps=document.querySelectorAll('#web .wart .wprice');if(ps[0]){const s=ps[0].querySelector('svg');s&&s.replaceWith(Object.assign(document.createElement('img'),{src:fr,style:'width:62px;height:auto'}))}
      if(ps[1]){const s=ps[1].querySelector('svg');s&&s.replaceWith(Object.assign(document.createElement('img'),{src:cl,style:'width:62px;height:auto'}))}}""",[du('/tmp/apps/img/bur_mega.webp','webp'),du('/tmp/apps/img/fries.webp','webp') if __import__('os').path.exists('/tmp/apps/img/fries.webp') else du('/tmp/apps/img/pf_fries.webp','webp'),du('/tmp/apps/img/bur_classic.webp','webp')])
    pg.wait_for_timeout(1200)
    pg.screenshot(path='/tmp/apps/s-web.png')
    c2=b.new_context(viewport={'width':390,'height':790},device_scale_factor=3,is_mobile=True,has_touch=True)
    c2.route('**/fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body=GF))
    m=c2.new_page();m.goto(U);m.wait_for_timeout(7000)
    m.screenshot(path='/tmp/apps/s-app.png')
    print(m.evaluate("getComputedStyle(document.body).backgroundColor"), m.evaluate("(()=>{const e=document.elementFromPoint(20,5);return e.className+' '+getComputedStyle(e).backgroundColor})()"))
    b.close()

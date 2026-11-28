from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1400,'height':1000},device_scale_factor=2)
    pg.goto('file:///tmp/apps/dev/devices.html');pg.wait_for_timeout(800)
    pg.locator('#L').screenshot(path='/tmp/apps/dev/laptop.png',omit_background=True)
    pg.locator('#P').screenshot(path='/tmp/apps/dev/phone.png',omit_background=True)
    b.close()

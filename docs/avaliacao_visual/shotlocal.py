import sys
from playwright.sync_api import sync_playwright
sys.path.insert(0,'F:/ClaudeTmp/direcao_visual/cp')
T={'desktop':(1440,900,1,'Mozilla/5.0 (Windows NT 10.0; Win64) Chrome/120 Safari/537.36',False),
 'tablet':(820,1180,2,'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1',True),
 'iphone':(390,844,3,'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1',True),
 'android':(412,915,2.625,'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120.0.0.0 Mobile Safari/537.36',True)}
tag=sys.argv[1]; pages=dict(a.split('=',1) for a in sys.argv[2:])
with sync_playwright() as p:
    b=p.chromium.launch()
    for t,(w,h,d,ua,m) in T.items():
        c=b.new_context(user_agent=ua,viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=m,has_touch=m); pg=c.new_page()
        for n,u in pages.items():
            pg.goto('http://localhost:4332/'+u,timeout=90000); pg.wait_for_timeout(2500)
            pg.screenshot(path=f'F:/ClaudeTmp/direcao_visual/cp/{tag}_{n}_{t}.png')
        c.close()
    b.close()

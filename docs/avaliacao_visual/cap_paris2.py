import random,time
from playwright.sync_api import sync_playwright
T={'desktop':(1440,900,1,'Mozilla/5.0 (Windows NT 10.0; Win64) Chrome/120 Safari/537.36',False),
 'tablet':(820,1180,2,'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1',True),
 'iphone':(390,844,3,'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1',True),
 'android':(412,915,2.625,'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120.0.0.0 Mobile Safari/537.36',True)}
P={'lista':'https://www.casaparisimoveis.com.br/venda/','ficha':'https://www.casaparisimoveis.com.br/imovel/apartamento-a-venda-canto-do-forte-praia-grande-sp/4679/'}
with sync_playwright() as p:
    b=p.chromium.launch()
    for pn,u in P.items():
        for t,(w,h,d,ua,m) in T.items():
            c=b.new_context(user_agent=ua,viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=m,has_touch=m); pg=c.new_page()
            pg.goto(u,timeout=60000); pg.wait_for_timeout(6000); pg.screenshot(path=f'paris_{pn}_{t}.png'); c.close(); print(pn,t,flush=True)
            time.sleep(random.uniform(3,9))
    b.close()

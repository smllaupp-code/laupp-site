import sys
from playwright.sync_api import sync_playwright
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'
JS="""()=>new Promise(r=>{let v=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)v+=e.value}).observe({type:'layout-shift',buffered:true});setTimeout(()=>{window.scrollTo(0,0);r(v)},4000)})"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,u in [('antes(laupp.com.br)','https://laupp.com.br/'),('depois(dev)','http://localhost:4332/'),('depois lista','http://localhost:4332/imoveis'),('depois ficha','http://localhost:4332/imovel/1065-apartamento-2-quartos-guilhermina')]:
        for w,h,d,m in ((390,844,3,True),(1440,900,1,False)):
            c=b.new_context(user_agent=UA if m else None,viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=m,has_touch=m); pg=c.new_page()
            pg.add_init_script("window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:'layout-shift',buffered:true})")
            pg.goto(u,timeout=90000); pg.wait_for_timeout(5000)
            for y in (600,1400): pg.evaluate(f'window.scrollTo(0,{y})'); pg.wait_for_timeout(800)
            print(n,w,round(pg.evaluate('window.__cls'),3),flush=True); c.close()
    b.close()

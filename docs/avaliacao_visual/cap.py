import random,time,os
from playwright.sync_api import sync_playwright
from PIL import Image
O='F:/ClaudeTmp/direcao_visual/cp/'; A='F:/ClaudeTmp/direcao_visual/artefato/img/'
T={'desktop':(1440,900,1,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',False),
 'tablet':(820,1180,2,'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',True),
 'iphone':(390,844,3,'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',True),
 'android':(412,915,2.625,'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',True)}
S={'paris':'https://www.casaparisimoveis.com.br/','antes':'https://laupp.com.br/','depois':'file:///F:/ClaudeTmp/direcao_visual/home_v8.html'}
with sync_playwright() as p:
    b=p.chromium.launch()
    for s,u in S.items():
        for t,(w,h,dsf,ua,mob) in T.items():
            c=b.new_context(user_agent=ua,viewport={'width':w,'height':h},device_scale_factor=dsf,is_mobile=mob,has_touch=mob)
            pg=c.new_page()
            try:
                pg.goto(u,timeout=45000); pg.wait_for_timeout(6000)
                pg.screenshot(path=f'{O}{s}_{t}.png')
                st='ok'
            except Exception as e: st='ERRO '+str(e)[:80]
            print(s,t,st,flush=True); c.close()
            if s!='depois': time.sleep(random.uniform(3,9))
    b.close()
for f in os.listdir(O):
    if f.endswith('.png'):
        im=Image.open(O+f).convert('RGB'); r=min(1,(1100 if 'desktop' in f else 820)/im.width); im=im.resize((int(im.width*r),int(im.height*r)),Image.LANCZOS)
        q=78
        while True:
            im.save(A+'cmp_'+f[:-4]+'.webp','WEBP',quality=q,method=6)
            if os.path.getsize(A+'cmp_'+f[:-4]+'.webp')<=240*1024 or q<=40: break
            q-=6
        print(f,im.size,os.path.getsize(A+'cmp_'+f[:-4]+'.webp')//1024,'KB')

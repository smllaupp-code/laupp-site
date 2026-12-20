"""Mostra o elemento de LCP e as requisições antes dele (celular 390, 4G simulado, CPU 4x). Uso: python -I tests/lcp_debug.py <url>"""
import sys, time
from playwright.sync_api import sync_playwright
URL = sys.argv[1]
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True)
    ctx = nav.new_context(viewport={'width': 390, 'height': 800}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)
    cdp.send('Network.enable')
    cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 150, 'downloadThroughput': 1.6 * 1024 * 1024 / 8, 'uploadThroughput': 750 * 1024 / 8})
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    pg.add_init_script("window.__lcp=[];new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp.push({t:Math.round(e.startTime),tag:e.element?e.element.tagName+'.'+e.element.className:'',url:e.url,size:e.size})}).observe({type:'largest-contentful-paint',buffered:true});")
    pg.goto(URL, wait_until='load', timeout=90000)
    time.sleep(3)
    print('LCP', pg.evaluate('window.__lcp'))
    print('nav', pg.evaluate("(()=>{const n=performance.getEntriesByType('navigation')[0];return {ttfb:Math.round(n.responseStart),dom:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd)}})()"))
    rs = pg.evaluate("performance.getEntriesByType('resource').map(r=>({n:r.name.split('/').slice(-1)[0].slice(0,50),i:r.initiatorType,s:Math.round(r.startTime),e:Math.round(r.responseEnd),kb:Math.round(r.transferSize/1024)})).sort((a,b)=>a.s-b.s)")
    for r in rs[:25]: print(r)
    nav.close()

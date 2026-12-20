"""Fontes de layout shift numa página. Uso: python -I tests/cls_debug.py <url> <largura>"""
import sys, time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    n = p.chromium.launch(headless=True)
    pg = n.new_page(viewport={'width': int(sys.argv[2]), 'height': 900})
    pg.add_init_script("window.__ls=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__ls.push({v:+e.value.toFixed(3),t:Math.round(e.startTime),src:(e.sources||[]).map(s=>s.node?(s.node.tagName+'.'+(s.node.className||'').toString().split(' ')[0]):'?').slice(0,4)})}).observe({type:'layout-shift',buffered:true});")
    pg.goto(sys.argv[1], wait_until='load'); time.sleep(3)
    for x in pg.evaluate('window.__ls'): print(x)
    n.close()

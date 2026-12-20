"""Prints do hero (lote 2). Uso: python -I tests/prints_lote2.py <base> <pasta_saida>"""
import sys
from playwright.sync_api import sync_playwright
BASE, OUT = sys.argv[1], sys.argv[2]
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True)
    for w, h, tag in ((1440, 900, '1440'), (390, 844, '390')):
        ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1 if w > 700 else 2, is_mobile=w < 700, has_touch=w < 700)
        pg = ctx.new_page()
        pg.goto(BASE + '/', wait_until='networkidle')
        pg.wait_for_timeout(2500)
        pg.screenshot(path=f'{OUT}/home_{tag}_topo.png')
        info = pg.evaluate("""() => ({sx: document.documentElement.scrollWidth - innerWidth,
          btn: (() => { const r = document.querySelector('.b4-ver').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), Math.round(r.height)]; })(),
          cm: (() => { const e = document.querySelector('#cc-main .cm'); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; })(),
          zap: (() => { const r = document.querySelector('.zap-flut-btn').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width)]; })(),
          h1: parseFloat(getComputedStyle(document.querySelector('h1')).fontSize), hero: Math.round(document.querySelector('.hero3').getBoundingClientRect().height)})""")
        print(tag, info)
        btn = pg.query_selector('#cc-main .cm__btn[data-role="necessary"]')
        if btn: btn.click(); pg.wait_for_timeout(800)
        pg.screenshot(path=f'{OUT}/home_{tag}_topo_sem_cookie.png')
        ctx.close()

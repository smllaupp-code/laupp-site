"""Prints e checagens do upgrade de /lancamentos (Playwright headless próprio, nunca Chrome com CDP).
Uso: python -I tests/prints_lanc_upgrade.py <URL_BASE_DA_PREVIA>
"""
import json
import random
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/')
saida = Path(__file__).parent / 'prints_lanc_upgrade'
saida.mkdir(exist_ok=True)
paginas = {
    'lista': '/lancamentos',
    'mapa': '/lancamentos?visao=mapa',
    'ficha': '/lancamentos/copenhagen',
    'ficha_mar': '/lancamentos/porto-marina',
}
rel = {}
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True)
    for larg, alt, tag in ((390, 844, '390'), (1440, 900, '1440')):
        ctx = nav.new_context(viewport={'width': larg, 'height': alt}, device_scale_factor=1)
        for nome, caminho in paginas.items():
            pg = ctx.new_page()
            erros = []
            pg.on('console', lambda m, e=erros: e.append(m.text[:200]) if m.type == 'error' else None)
            pg.goto(base + caminho, wait_until='networkidle')
            if nome == 'mapa':
                pg.wait_for_selector('.leaflet-marker-icon', timeout=15000)
                time.sleep(2)
            r = pg.evaluate("""() => ({
              overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
              h1: document.querySelectorAll('h1').length,
              pins: document.querySelectorAll('.lm-pin').length,
              clusters: document.querySelectorAll('.marker-cluster').length,
              barra: !!document.querySelector('.lh-barra') && getComputedStyle(document.querySelector('.lh-barra')).display,
              ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => { try { return Object.keys(JSON.parse(s.textContent)); } catch (e) { return 'INVALIDO'; } }),
              unidades: document.querySelectorAll('#lc-unid-t').length,
              tipologias: document.querySelectorAll('.lc-quero-tip').length,
              aviso: document.body.innerText.includes('*Consulte condições e taxas'),
              ri: /R\\.I\\./.test(document.body.innerText),
            })""")
            r['errosConsole'] = erros
            rel[f'{nome}_{tag}'] = r
            pg.screenshot(path=str(saida / f'{nome}_{tag}_topo.png'))
            pg.screenshot(path=str(saida / f'{nome}_{tag}_full.png'), full_page=True)
            pg.close()
            time.sleep(random.uniform(1, 2))
        ctx.close()
    nav.close()
(saida / 'relatorio.json').write_text(json.dumps(rel, ensure_ascii=False, indent=1), encoding='utf-8')
print(json.dumps(rel, ensure_ascii=False, indent=1))

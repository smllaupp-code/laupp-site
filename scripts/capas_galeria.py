"""Le a galeria completa (todas as fotos) das paginas /imovel/<codigo> dos imoveis indicados e grava F:/ClaudeTmp/redesign/galerias.json {codigo: [urls]}.
Uso: python -I scripts/capas_galeria.py https://laupp.com.br  (usa capas_fracas.json). Pausa aleatoria 3-9 s entre paginas; para em erro."""
import json, re, sys, time, random
from pathlib import Path
from playwright.sync_api import sync_playwright
site = sys.argv[1].rstrip('/'); base = Path('F:/ClaudeTmp/redesign')
fracos = json.loads((base / 'capas_fracas.json').read_text()); arq = base / 'galerias.json'
g = json.loads(arq.read_text()) if arq.exists() else {}
with sync_playwright() as p:
    nav = p.chromium.launch(); pg = nav.new_page()
    for cod in fracos:
        if cod in g: continue
        r = pg.goto(f'{site}/imovel/{cod}', wait_until='networkidle')
        if r.status >= 400: print('parou', cod, r.status); break
        pg.wait_for_timeout(1500)
        urls = pg.evaluate("()=>[...document.querySelectorAll('img')].map(i=>i.currentSrc||i.src).filter(s=>s.includes('imagedelivery.net'))")
        g[cod] = list(dict.fromkeys(urls)); arq.write_text(json.dumps(g)); print(cod, len(g[cod]), flush=True)
        time.sleep(random.uniform(3, 9))
    nav.close()

"""Comparativo por SEÇÃO no celular (Pixel 7 emulado, 412×915, DPR 2.625): Casa Paris × prévia v5 nos mesmos pontos.
Uso: python -I tests/secoes_celular.py [--so-v5]. 1 navegador por vez; Casa Paris = 1 carga."""
import sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
OUT = Path(r"D:\ProjetosClaude\Sistemas\site_laupp\docs\v5_prints\celular_secoes"); OUT.mkdir(parents=True, exist_ok=True)
SITES = {
    'casaparis': ('https://www.casaparisimoveis.com.br/', ['Grandes sonhos', 'Separamos alguns', 'Destaque', 'Oportunidades', 'Leia nossos', 'ATENDIMENTO']),
    'v5': ('https://laupp-site-preview.pages.dev/', ['Seu lugar perto', 'Separamos alguns', 'Imóveis em destaque', 'Oportunidades únicas', 'Leia nossos', 'ATENDIMENTO']),
}
NOMES = ['1_hero', '2_atalhos', '3_destaques', '4_oportunidades', '5_blog', '6_rodape']
so_v5 = '--so-v5' in sys.argv
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True)
    for site, (url, textos) in SITES.items():
        if so_v5 and site != 'v5':
            continue
        ctx = nav.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2.625, is_mobile=True, has_touch=True,
                              user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36')
        pg = ctx.new_page(); pg.goto(url, wait_until='load', timeout=90000); time.sleep(4)
        # rola a página toda devagar para carregar o que é preguiçoso
        h = pg.evaluate('document.documentElement.scrollHeight')
        for y in range(0, h, 600):
            pg.evaluate(f'scrollTo(0,{y})'); time.sleep(0.15)
        for nome, t in zip(NOMES, textos):
            if nome == '1_hero':
                pg.evaluate('scrollTo(0,0)')
            else:
                loc = pg.get_by_text(t, exact=False).first
                try:
                    y = loc.evaluate('e => e.getBoundingClientRect().top + scrollY')
                    pg.evaluate(f'scrollTo(0,{max(0, y - 90)})')
                except Exception as e:
                    print(site, nome, 'não achou', t); continue
            time.sleep(1.2)
            pg.screenshot(path=str(OUT / f'{site}_{nome}.png'))
        ctx.close()
    nav.close()
for nome in NOMES:
    a, b = OUT / f'casaparis_{nome}.png', OUT / f'v5_{nome}.png'
    if not (a.exists() and b.exists()):
        continue
    ia, ib = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    alt = 1100
    ia = ia.resize((round(ia.width * alt / ia.height), alt)); ib = ib.resize((round(ib.width * alt / ib.height), alt))
    f = Image.new('RGB', (ia.width + ib.width + 60, alt + 50), (30, 36, 40)); d = ImageDraw.Draw(f)
    d.text((20, 15), 'Casa Paris (Pixel 7)', fill=(240, 232, 214)); d.text((ia.width + 40, 15), 'Previa v5 (Pixel 7)', fill=(240, 232, 214))
    f.paste(ia, (20, 40)); f.paste(ib, (ia.width + 40, 40)); f.save(OUT / f'comparativo_{nome}.png', optimize=True)
print('ok')

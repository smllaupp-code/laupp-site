"""Matriz cross-browser Casa Paris × prévia v5 (06/11/2026). Uso: python -I tests/crossbrowser.py <chromium|webkit|firefox>
Para webkit/firefox defina PLAYWRIGHT_BROWSERS_PATH=D:\\ProjetosClaude\\Ferramentas\\PlaywrightBrowsers.
Uma carga por PÁGINA por motor em cada site (a largura muda por redimensionamento): Casa Paris = 3 cargas por motor, com
pausa de 10–20 s entre elas. Um navegador por vez."""
import sys, time, random
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

MOTOR = sys.argv[1]
OUT = Path(r"D:\ProjetosClaude\Sistemas\site_laupp\docs\v5_prints\crossbrowser"); OUT.mkdir(parents=True, exist_ok=True)
CONFIGS = {
    'chromium': [('android_pixel7', 412, 915, True), ('android_galaxy', 360, 780, True), ('win_1366', 1366, 768, False), ('win_1536', 1536, 864, False), ('win_1920', 1920, 1080, False)],
    'webkit': [('iphone14', 390, 844, True), ('iphone_se', 375, 667, True), ('ipad', 820, 1180, True), ('mac_1440', 1440, 900, False), ('mac_1920', 1920, 1080, False)],
    'firefox': [('firefox_1440', 1440, 900, False)],
}[MOTOR]
SITES = {
    'casaparis': ('https://www.casaparisimoveis.com.br', {'home': '/', 'lista': '/venda', 'ficha': '/imovel/apartamento-a-venda-canto-do-forte-praia-grande-sp/18550'},
                  ['Separamos alguns', 'Destaque', 'Oportunidades', 'Leia nossos', 'ATENDIMENTO']),
    'v5': ('https://laupp-site-preview.pages.dev', {'home': '/', 'lista': '/imoveis', 'ficha': '/imovel/1067-apartamento-1-quarto-vista-mar-vila-balnearia'},
           ['Separamos alguns', 'Imóveis em destaque', 'Oportunidades únicas', 'Leia nossos', 'ATENDIMENTO']),
}
SECOES = ['2_atalhos', '3_destaques', '4_oportunidades', '5_blog', '6_rodape']


def capturar(pg, site, pagina, cfg, textos):
    nome, w, h, _ = cfg
    pg.set_viewport_size({'width': w, 'height': h}); time.sleep(1.2)
    pg.evaluate('scrollTo(0,0)'); time.sleep(0.5)
    pg.screenshot(path=str(OUT / f'{site}_{nome}_{pagina}_1.png'))
    if pagina != 'home':
        return
    alt = pg.evaluate('document.documentElement.scrollHeight')
    for y in range(0, alt, 700):
        pg.evaluate(f'scrollTo(0,{y})'); time.sleep(0.08)
    for sec, t in zip(SECOES, textos):
        try:
            y = pg.get_by_text(t, exact=False).first.evaluate('e => e.getBoundingClientRect().top + scrollY')
            pg.evaluate(f'scrollTo(0,{max(0, y - 90)})'); time.sleep(0.8)
            pg.screenshot(path=str(OUT / f'{site}_{nome}_home_{sec}.png'))
        except Exception:
            print(site, nome, 'sem', t)


with sync_playwright() as p:
    eng = getattr(p, MOTOR)
    nav = eng.launch(headless=True)
    for site, (base, paginas, textos) in SITES.items():
        movel = [c for c in CONFIGS if c[3]]
        fixo = [c for c in CONFIGS if not c[3]]
        for grupo in (movel, fixo):
            if not grupo:
                continue
            opts = {'viewport': {'width': grupo[0][1], 'height': grupo[0][2]}}
            if grupo[0][3] and MOTOR != 'firefox':
                opts.update(is_mobile=True, has_touch=True, device_scale_factor=2)
            ctx = nav.new_context(**opts)
            for pagina, cam in paginas.items():
                pg = ctx.new_page()
                pg.goto(base + cam, wait_until='load', timeout=90000); time.sleep(3)
                for cfg in grupo:
                    capturar(pg, site, pagina, cfg, textos)
                pg.close()
                if site == 'casaparis':
                    time.sleep(random.uniform(10, 20))
            ctx.close()
    nav.close()

# comparativos por seção e navegador
for nome, w, h, _ in CONFIGS:
    for arq in sorted(OUT.glob(f'v5_{nome}_*.png')):
        par = OUT / arq.name.replace('v5_', 'casaparis_', 1)
        if not par.exists():
            continue
        a, b = Image.open(par).convert('RGB'), Image.open(arq).convert('RGB')
        alt = 900 if h <= 1000 else 1000
        a = a.resize((round(a.width * alt / a.height), alt)); b = b.resize((round(b.width * alt / b.height), alt))
        f = Image.new('RGB', (a.width + b.width + 60, alt + 50), (30, 36, 40)); d = ImageDraw.Draw(f)
        d.text((20, 15), f'Casa Paris ({nome})', fill=(240, 232, 214)); d.text((a.width + 40, 15), f'Previa v5 ({nome})', fill=(240, 232, 214))
        f.paste(a, (20, 40)); f.paste(b, (a.width + 40, 40))
        f.save(OUT / ('cmp_' + arq.name.replace('v5_', '', 1)), optimize=True)
print('ok', MOTOR)

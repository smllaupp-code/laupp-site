# Laboratório do hero: injeta CSS candidato na home (prévia ou produção), tira print e mede contraste no PIOR pixel atrás do texto.
# Uso: python -I hero_lab.py <url> <arquivo_css> <saida_prefixo>
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

url, css_file, saida = sys.argv[1], sys.argv[2], sys.argv[3]
css = Path(css_file).read_text(encoding="utf-8") if css_file != "-" else ""

def lum(rgb):
    def c(v):
        v = v / 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = rgb[:3]
    return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b)

def contraste(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)

ALVOS = [(".hero3-titulo", (255, 255, 255), "H1 branco", 3.0), (".hero3-acento", None, "acento dourado", 3.0),
         (".hero3-sub", (255, 255, 255), "subtítulo", 4.5)]

with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, mob, tag in [(1440, 900, False, "1440"), (390, 844, True, "390")]:
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, is_mobile=mob, has_touch=mob)
        pg = ctx.new_page()
        pg.goto(url, wait_until="networkidle")
        if css:
            pg.add_style_tag(content=css)
        pg.add_style_tag(content="#cc-main{display:none!important}")
        pg.wait_for_timeout(1200)
        pg.screenshot(path=f"{saida}_{tag}.png")
        caixas = {}
        cores = {}
        for sel, cor, nome, meta in ALVOS:
            el = pg.query_selector(sel)
            if not el:
                continue
            caixas[nome] = el.bounding_box()
            cores[nome] = cor or tuple(int(x) for x in pg.evaluate(f"getComputedStyle(document.querySelector('{sel}')).color").replace("rgb(", "").replace("rgba(", "").replace(")", "").split(",")[:3])
        # esconder texto para ver o fundo
        pg.add_style_tag(content=".hero3-titulo,.hero3-acento,.hero3-sub,.hero3-eyebrow{color:transparent!important;text-shadow:none!important}")
        pg.wait_for_timeout(300)
        pg.screenshot(path=f"{saida}_{tag}_fundo.png")
        im = Image.open(f"{saida}_{tag}_fundo.png").convert("RGB")
        for sel, cor, nome, meta in ALVOS:
            bb = caixas.get(nome)
            if not bb:
                continue
            x0, y0 = int(bb["x"]), int(bb["y"])
            x1, y1 = int(bb["x"] + bb["width"]), int(bb["y"] + bb["height"])
            pior, pix = 99, None
            for x in range(max(0, x0), min(im.width, x1), 3):
                for y in range(max(0, y0), min(im.height, y1), 3):
                    c = contraste(cores[nome], im.getpixel((x, y)))
                    if c < pior:
                        pior, pix = c, im.getpixel((x, y))
            print(f"{tag} {nome}: pior {pior:.2f} (meta {meta}) {'OK' if pior >= meta else 'ABAIXO'}")
        ctx.close()
    b.close()

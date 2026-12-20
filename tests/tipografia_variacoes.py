"""Duas variações de tipografia da home (1ª dobra, 1440) ao lado da Casa Paris. Uso: python -I tests/tipografia_variacoes.py
A = Lora (títulos) + Inter (corpo); B = Cormorant Garamond (títulos) + Inter. A troca é só o atributo data-tipografia no <html>."""
import time
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

RAIZ = Path(r"D:\ProjetosClaude\Sistemas\site_laupp\docs\v5_prints")
SAIDA = RAIZ / "tipografia"
SAIDA.mkdir(exist_ok=True)
BASE = "https://laupp-site-preview.pages.dev"

with sync_playwright() as p:
    nav = p.chromium.launch(headless=True)
    for chave, attr in (("A", ""), ("B", "b")):
        for nome, larg, alt, path in (("home", 1440, 900, "/"), ("lista", 1440, 900, "/imoveis")):
            pg = nav.new_page(viewport={"width": larg, "height": alt})
            pg.goto(BASE + path, wait_until="load", timeout=60000)
            if attr:
                pg.evaluate(f"document.documentElement.setAttribute('data-tipografia','{attr}')")
            time.sleep(2.5)
            pg.evaluate("scrollTo(0,0)")
            pg.screenshot(path=str(SAIDA / f"{nome}_{chave}.png"))
            pg.close()
    nav.close()

for nome in ("home", "lista"):
    cp = Image.open(RAIZ / "casaparis" / f"{nome}_1440_dobra.png").convert("RGB")
    a = Image.open(SAIDA / f"{nome}_A.png").convert("RGB")
    b = Image.open(SAIDA / f"{nome}_B.png").convert("RGB")
    h = 700
    ims = [(t, im.resize((round(im.width * h / im.height), h))) for t, im in (("Casa Paris (Roboto)", cp), ("A: Lora + Inter (padrao)", a), ("B: Cormorant Garamond + Inter", b))]
    folha = Image.new("RGB", (sum(i.width for _, i in ims) + 20 * 4, h + 56), (30, 36, 40))
    d = ImageDraw.Draw(folha)
    x = 20
    for t, im in ims:
        d.text((x, 14), t, fill=(240, 232, 214))
        folha.paste(im, (x, 40))
        x += im.width + 20
    folha.save(SAIDA / f"{nome}_CasaParis_A_B.png", optimize=True)
print("ok")

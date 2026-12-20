"""Prints antes/depois do bloco de SEO (home, lista, ficha; celular 390 e PC 1440, dobra e página inteira).
Um navegador headless por vez, sem porta de depuração (não usa CDP). Só o NOSSO site, pausa de 1–2 s.
Uso: python -I tests/prints_seo_exec.py <antes|depois> [base]
Saída: docs/seo_exec_2026-11-06/prints/<fase>/<pagina>_<largura>_<dobra|completa>.png
Comparar: python -I tests/prints_seo_exec.py comparar  → lado a lado + diferença em pixels (%)."""
import random
import sys
import time
from pathlib import Path

RAIZ = Path(r"D:\ProjetosClaude\Sistemas\site_laupp\docs\seo_exec_2026-11-06\prints")
PAGINAS = {"home": "/", "lista": "/imoveis", "ficha": "/imovel/1067-apartamento-1-quarto-vista-mar-vila-balnearia"}
LARGURAS = {390: (390, 844, True), 1440: (1440, 900, False)}


def capturar(fase: str, base: str) -> None:
    from playwright.sync_api import sync_playwright

    saida = RAIZ / fase
    saida.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        nav = p.chromium.launch(headless=True)
        for larg, (w, h, movel) in LARGURAS.items():
            ctx = nav.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, is_mobile=movel, has_touch=movel, locale="pt-BR")
            pg = ctx.new_page()
            for nome, cam in PAGINAS.items():
                pg.goto(base.rstrip("/") + cam, wait_until="networkidle", timeout=60000)
                pg.wait_for_timeout(800)
                pg.screenshot(path=str(saida / f"{nome}_{larg}_dobra.png"))
                pg.screenshot(path=str(saida / f"{nome}_{larg}_completa.png"), full_page=True)
                time.sleep(random.uniform(1, 2))
            ctx.close()
        nav.close()
    print("ok", saida)


def comparar() -> None:
    from PIL import Image, ImageChops

    destino = RAIZ / "comparativo"
    destino.mkdir(parents=True, exist_ok=True)
    for a in sorted((RAIZ / "antes").glob("*.png")):
        d = RAIZ / "depois" / a.name
        if not d.exists():
            continue
        ia, idp = Image.open(a).convert("RGB"), Image.open(d).convert("RGB")
        w, h = max(ia.width, idp.width), max(ia.height, idp.height)
        pa, pd = Image.new("RGB", (w, h), "white"), Image.new("RGB", (w, h), "white")
        pa.paste(ia), pd.paste(idp)
        dif = ImageChops.difference(pa, pd).convert("L").point(lambda v: 255 if v > 24 else 0)
        pct = 100 * sum(dif.histogram()[255:]) / (w * h)
        lado = Image.new("RGB", (w * 2 + 20, h), "white")
        lado.paste(pa, (0, 0)), lado.paste(pd, (w + 20, 0))
        lado.save(destino / a.name)
        print(f"{a.name}: {ia.size} -> {idp.size} · pixels diferentes {pct:.2f}%")


if __name__ == "__main__":
    fase = sys.argv[1] if len(sys.argv) > 1 else "antes"
    if fase == "comparar":
        comparar()
    else:
        capturar(fase, sys.argv[2] if len(sys.argv) > 2 else "https://laupp-site-preview.pages.dev")

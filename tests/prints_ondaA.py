# Prints da Onda A (1440 e 390) + checagens de erro de console e rolagem horizontal. Chromium do Playwright (sem porta CDP,
# perfil temporário). Só o NOSSO site/prévia, pausa de 1–2 s entre páginas.
# Uso: python -I tests/prints_ondaA.py <BASE> <SAIDA> [sufixo]
import json, random, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/")
SAIDA = Path(sys.argv[2]); SAIDA.mkdir(parents=True, exist_ok=True)
SUF = sys.argv[3] if len(sys.argv) > 3 else ""
IMOVEL = "/imovel/1058"
PAGINAS = [
    ("home", "/", None),
    ("lista", "/imoveis", None),
    ("lista_filtros", "/imoveis?negocio=comprar&bairro=aviacao,guilhermina&quartos=2&caract=mobiliado", None),
    ("lista_vazia", "/imoveis?quartos=4&caract=na-planta", None),
    ("lista_mapa", "/imoveis?visao=mapa", None),
    ("imovel", IMOVEL, None),
]
resumo = {}
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True)
    for largura, altura, movel in ((1440, 900, False), (390, 844, True)):
        ctx = nav.new_context(viewport={"width": largura, "height": altura}, locale="pt-BR", device_scale_factor=1, is_mobile=movel, has_touch=movel)
        pg = ctx.new_page()
        erros = []
        pg.on("console", lambda m: erros.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: erros.append(str(e)))
        for nome, cam, _ in PAGINAS:
            erros.clear()
            pg.goto(BASE + cam, wait_until="load"); pg.wait_for_timeout(1800)
            pg.screenshot(path=str(SAIDA / f"laupp_{nome}_{largura}_dobra{SUF}.png"), full_page=False)
            pg.screenshot(path=str(SAIDA / f"laupp_{nome}_{largura}{SUF}.png"), full_page=True)
            rolagem = pg.evaluate("() => document.documentElement.scrollWidth > document.documentElement.clientWidth")
            resumo[f"{nome}_{largura}"] = {"rolagem_horizontal": rolagem, "erros_console": list(erros)}
            print(f"{nome:14} {largura:5} rolagem_h={rolagem} erros={erros[:2]}", flush=True)
            time.sleep(random.uniform(1, 2))
        if movel:
            pg.goto(BASE + "/", wait_until="load"); pg.wait_for_timeout(1200)
            pg.click("[data-abrir-gaveta]"); pg.wait_for_timeout(700)
            pg.screenshot(path=str(SAIDA / f"laupp_menu_aberto_{largura}{SUF}.png"))
            pg.keyboard.press("Escape")
            pg.goto(BASE + "/imoveis", wait_until="load"); pg.wait_for_timeout(1200)
            pg.click("[data-abrir-painel]"); pg.wait_for_timeout(700)
            pg.screenshot(path=str(SAIDA / f"laupp_filtros_aberto_{largura}{SUF}.png"))
        else:
            pg.goto(BASE + "/", wait_until="load"); pg.wait_for_timeout(1200)
            pg.click(".mega-btn"); pg.wait_for_timeout(500)
            pg.screenshot(path=str(SAIDA / f"laupp_menu_aberto_{largura}{SUF}.png"), clip={"x": 0, "y": 0, "width": largura, "height": 420})
            pg.goto(BASE + IMOVEL, wait_until="load"); pg.wait_for_timeout(1200)
            pg.click("[data-abrir-visor='0']"); pg.wait_for_timeout(2500)
            pg.screenshot(path=str(SAIDA / f"laupp_galeria_aberta_{largura}{SUF}.png"))
        ctx.close()
    nav.close()
(SAIDA / f"prints_resumo{SUF}.json").write_text(json.dumps(resumo, ensure_ascii=False, indent=1), encoding="utf-8")

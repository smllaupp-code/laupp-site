"""Comparativos Casa Paris | prévia v5 (e produção quando houver print). Uso: python -I tests/comparativos_v5.py
Entrada: docs/v5_prints/v5/<pagina>_<largura>_<dobra|completa>.png, referencias/.../comparativos (CP 1440/390),
docs/v5_prints/casaparis/*_1920_dobra.png (CP 1920) e docs/v5_prints/producao/*.png (opcional).
Saída: docs/v5_prints/comparativos/<pagina>_<largura>_<dobra|completa>.png"""
from pathlib import Path
from PIL import Image, ImageDraw

RAIZ = Path(r"D:\ProjetosClaude\Sistemas\site_laupp")
CP_EST = RAIZ / "referencias" / "casaparis_estudo_total_2026-11-06" / "comparativos"
CP_1920 = RAIZ / "docs" / "v5_prints" / "casaparis"
V5 = RAIZ / "docs" / "v5_prints" / "v5"
PROD = RAIZ / "docs" / "v5_prints" / "producao"
SAIDA = RAIZ / "docs" / "v5_prints" / "comparativos"
SAIDA.mkdir(parents=True, exist_ok=True)

# pagina v5 -> prefixo do arquivo da Casa Paris (estudo)
CP_NOME = {"home": "home", "lista": "lista", "ficha": "imovel1", "sobre": "sobre", "contato": "contato", "anunciar": "anunciar", "blog": "blog", "favoritos": "favoritos"}


def cp_arquivo(pag: str, larg: int, tipo: str) -> Path | None:
    p = CP_1920 / f"{pag}_{larg}_{tipo}.png"
    return p if p.exists() else None


def altura_alvo(tipo: str) -> int:
    return 900 if tipo == "dobra" else 2600


def preparar(p: Path, alvo: int) -> Image.Image:
    im = Image.open(p).convert("RGB")
    im = im.crop((0, 0, im.width, min(im.height, alvo * 2)))
    return im.resize((max(1, round(im.width * alvo / im.height)), alvo), Image.LANCZOS) if im.height > alvo else im


def main() -> None:
    n = 0
    for arq in sorted(V5.glob("*_*_*.png")):
        pag, larg, tipo = arq.stem.rsplit("_", 2)
        larg_i = int(larg)
        cp = cp_arquivo(pag, larg_i, tipo)
        pr = PROD / arq.name
        itens = [("Casa Paris", cp), ("Produção (laupp.com.br)", pr if pr.exists() else None), ("Prévia v5", arq)]
        itens = [(t, p) for t, p in itens if p is not None]
        if len(itens) < 2:
            continue
        alvo = altura_alvo(tipo)
        ims = [(t, preparar(p, alvo)) for t, p in itens]
        gap, topo = 20, 36
        folha = Image.new("RGB", (sum(i.width for _, i in ims) + gap * (len(ims) + 1), max(i.height for _, i in ims) + topo + gap), (30, 36, 40))
        d = ImageDraw.Draw(folha)
        x = gap
        for t, im in ims:
            d.text((x, 10), t, fill=(240, 232, 214))
            folha.paste(im, (x, topo))
            x += im.width + gap
        folha.save(SAIDA / arq.name, optimize=True)
        n += 1
    print("comparativos:", n, "em", SAIDA)


main()

# Comparativo lado a lado da HOME: Casa Paris (referência) | PRÉVIA NOVA. Uso: python -I tests/comparativo_home_v4.py
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(r"D:\ProjetosClaude\Sistemas\site_laupp")
CP = RAIZ / "referencias" / "casaparis_estudo_total_2026-11-06" / "comparativos"
NOVO = RAIZ / "docs" / "redesign_ondaA_prints" / "previa_v4"
SAIDA = RAIZ / "docs" / "redesign_ondaA_prints" / "comparativos_v4"
SAIDA.mkdir(parents=True, exist_ok=True)
try:
    FONTE = ImageFont.truetype("arial.ttf", 26)
except Exception:
    FONTE = ImageFont.load_default()

CONJ = [
    ("home_1440_dobra", "casaparis_home_1440_dobra.png", "home_1440_dobra.png", 900),
    ("home_1440_completa", "casaparis_home_1440.png", "home_1440_completa.png", 3000),
    ("home_390_dobra", "casaparis_home_390_dobra.png", "home_390_dobra.png", 844),
]


def carregar(p: Path, altura: int) -> Image.Image:
    im = Image.open(p).convert("RGB")
    return im.resize((max(1, round(im.width * altura / im.height)), altura), Image.LANCZOS)


for nome, cp, novo, altura in CONJ:
    ims = [carregar(CP / cp, altura), carregar(NOVO / novo, altura)]
    gap, topo = 24, 44
    folha = Image.new("RGB", (sum(i.width for i in ims) + gap * 3, altura + topo + gap), (30, 36, 40))
    d = ImageDraw.Draw(folha)
    x = gap
    for im, t in zip(ims, ["Casa Paris (referência)", "PRÉVIA NOVA (laupp-site-preview)"]):
        d.text((x, 8), t, fill=(240, 232, 214), font=FONTE)
        folha.paste(im, (x, topo))
        x += im.width + gap
    folha.save(SAIDA / f"comparativo_{nome}.png", optimize=True)
    print("ok", nome, folha.size)

# Monta os comparativos lado a lado: Casa Paris | nosso site ANTES | nosso site AGORA (prévia). Uso: python -I tests/montar_comparativos.py
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
RAIZ = Path(r"D:\ProjetosClaude\Sistemas\site_laupp")
EST = RAIZ / "referencias" / "casaparis_estudo_total_2026-11-06" / "comparativos"
NOVO = RAIZ / "docs" / "redesign_ondaA_prints" / "previa"
SAIDA = RAIZ / "docs" / "redesign_ondaA_prints" / "comparativos"; SAIDA.mkdir(parents=True, exist_ok=True)
try: FONTE = ImageFont.truetype("arial.ttf", 26)
except Exception: FONTE = ImageFont.load_default()
CONJ = [  # nome, casa paris, antes, agora, largura base
    ("home_1440_dobra", "casaparis_home_1440_dobra.png", "laupp_home_1440_dobra.png", "laupp_home_1440_dobra.png"),
    ("home_390_dobra", "casaparis_home_390_dobra.png", "laupp_home_390_dobra.png", "laupp_home_390_dobra.png"),
    ("home_1440_completa", "casaparis_home_1440.png", "laupp_home_1440.png", "laupp_home_1440.png"),
    ("home_390_completa", "casaparis_home_390.png", "laupp_home_390.png", "laupp_home_390.png"),
    ("lista_1440_dobra", "casaparis_lista_1440_dobra.png", "laupp_lista_1440_dobra.png", "laupp_lista_1440_dobra.png"),
    ("lista_390_dobra", "casaparis_lista_390_dobra.png", "laupp_lista_390_dobra.png", "laupp_lista_390_dobra.png"),
    ("lista_1440_completa", "casaparis_lista_1440.png", "laupp_lista_1440.png", "laupp_lista_1440.png"),
    ("imovel_1440_dobra", "casaparis_imovel1_1440_dobra.png", "laupp_imovel1_1440_dobra.png", "laupp_imovel_1440_dobra.png"),
    ("imovel_390_dobra", "casaparis_imovel1_390_dobra.png", "laupp_imovel1_390_dobra.png", "laupp_imovel_390_dobra.png"),
    ("imovel_1440_completa", "casaparis_imovel1_1440.png", "laupp_imovel1_1440.png", "laupp_imovel_1440.png"),
    ("menu_aberto_390", "casaparis_home_menu_aberto_390.png", "laupp_home_menu_aberto_390.png", "laupp_menu_aberto_390.png"),
    ("galeria_aberta_1440", "casaparis_imovel1_galeria_aberta_1440.png", "laupp_imovel1_galeria_aberta_1440.png", "laupp_galeria_aberta_1440.png"),
]
def carregar(p: Path, altura: int) -> Image.Image:
    im = Image.open(p).convert("RGB"); return im.resize((max(1, round(im.width * altura / im.height)), altura), Image.LANCZOS)
for nome, cp, antes, agora in CONJ:
    try:
        altura = min(2400, max(Image.open(EST / cp).height, 900)) if "completa" not in nome else 2600
        altura = 900 if "completa" not in nome else 2600
        ims = [carregar(EST / cp, altura), carregar(EST / antes, altura), carregar(NOVO / agora, altura)]
    except FileNotFoundError as e:
        print("faltou", e); continue
    tit = ["Casa Paris (referência)", "laupp.com.br ANTES", "PRÉVIA (Onda A)"]
    gap, topo = 24, 44
    W = sum(i.width for i in ims) + gap * 4; H = altura + topo + gap
    folha = Image.new("RGB", (W, H), (30, 36, 40)); d = ImageDraw.Draw(folha); x = gap
    for i, t in zip(ims, tit):
        d.text((x, 8), t, fill=(240, 232, 214), font=FONTE); folha.paste(i, (x, topo)); x += i.width + gap
    folha.save(SAIDA / f"comparativo_{nome}.png", optimize=True); print("ok", nome, folha.size)

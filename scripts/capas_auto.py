"""Escolhe a capa de cada imovel dos cartoes da home e da lista (fachada, sala ou vista antes de teto, parede ou comodo vazio).
Uso: python -I scripts/capas_auto.py <URL do site> [max_imoveis] -> grava src/lib/capas_auto.json {codigo: indice no carrossel}.
Anti-ban: 1 imagem por vez, pausa aleatoria de 3 a 9 s; para no 1o erro HTTP 403/429. Nao serve de curadoria final: a lista manual (curadoria.ts) vence."""
import io, json, re, sys, time, random, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

site = sys.argv[1].rstrip('/'); maximo = int(sys.argv[2]) if len(sys.argv) > 2 else 30
saida = Path(__file__).resolve().parent.parent / 'src' / 'lib' / 'capas_auto.json'
cache = Path('F:/ClaudeTmp/redesign/fotos'); cache.mkdir(parents=True, exist_ok=True)

def nota(im: Image.Image) -> float:
    # 19/12 v2 (pedido do Design): sala/varanda/vista antes de fachada; descarta escura, borrada, ceu demais, comodo vazio
    a = np.asarray(im.convert('RGB').resize((160, 120)), dtype=np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gray = a.mean(-1)
    topo = slice(0, 48)
    ceu = float(np.mean((b[topo] > r[topo] + 15) & (b[topo] > g[topo]) & (gray[topo] > 110)))
    mx, mn = a.max(-1), a.min(-1)
    sat = float(np.mean((mx - mn) / np.maximum(mx, 1)))
    claro = float(gray.mean())
    gx = np.abs(np.diff(gray, axis=1)); gy = np.abs(np.diff(gray, axis=0))
    centro = (gx[30:100, 30:130].mean() + gy[30:100, 30:130].mean())
    detalhe = min(centro / 14.0, 1.0)
    lap = gray[1:-1, 1:-1] * 4 - gray[:-2, 1:-1] - gray[2:, 1:-1] - gray[1:-1, :-2] - gray[1:-1, 2:]
    nitidez = min(float(lap.var()) / 250.0, 1.0)
    vazio = 1.0 if (claro > 165 and sat < 0.14) else 0.0
    forro = 1.0 if (gray[:18].std() < 9 and gray[:18].mean() > 150) else 0.0
    escuro = 1.0 if claro < 85 else 0.0
    estoura = 1.0 if claro > 200 else 0.0
    return 1.2 * detalhe + 0.8 * nitidez + 0.8 * min(sat, 0.35) / 0.35 - 2.5 * max(0.0, ceu - 0.30) - 1.0 * vazio - 0.6 * forro - 1.2 * escuro - 0.6 * estoura

lista_cards = Path('F:/ClaudeTmp/redesign/cards_urls.json')
cards = {}
if lista_cards.exists(): cards = {int(k): v for k, v in json.loads(lista_cards.read_text()).items()}
else:
  with sync_playwright() as p:
    nav = p.chromium.launch(); pg = nav.new_context(viewport={'width': 1440, 'height': 900}).new_page()
    cards = {}
    paginas = ['/', '/imoveis'] + [f'/imoveis?pagina={n}' for n in range(2, 40)]  # 19/12: todas as paginas da lista (para ao achar pagina sem cartao novo)
    for caminho in paginas:
        novos = 0
        pg.goto(site + caminho, wait_until='networkidle'); pg.wait_for_timeout(2500)
        for c in pg.evaluate("""()=>[...document.querySelectorAll('.card')].map(c=>({h:(c.querySelector('a[href^="/imovel/"]')||{getAttribute:()=>''}).getAttribute('href'),i:[...c.querySelectorAll('img')].map(i=>i.currentSrc||i.src)}))"""):
            m = re.search(r'/imovel/(\d+)', c['h'] or '')
            if m and c['i'] and int(m.group(1)) not in cards: cards[int(m.group(1))] = c['i'][:5]; novos = novos + 1
        time.sleep(random.uniform(3, 9))
        if novos == 0 and caminho.startswith('/imoveis?pagina='): break
    nav.close()
  lista_cards.write_text(json.dumps(cards))
res = json.loads(saida.read_text()) if saida.exists() else {}
for cod, urls in list(cards.items())[:maximo]:
    if str(cod) in res: continue
    notas = []
    for u in urls:
        arq = cache / (re.sub(r'\W', '_', u)[-60:] + '.jpg')
        for alt in (u, re.sub(r'w=\d+,h=\d+', 'w=480,h=360', u), re.sub(r'w=\d+,h=\d+', 'w=800,h=600', u), re.sub(r'w=\d+,h=\d+', 'w=320,h=240', u)):
            ja = cache / (re.sub(r'\W', '_', alt)[-60:] + '.jpg')
            if ja.exists(): arq = ja; break  # 19/12: mesma foto em outra largura ja baixada
        if not arq.exists():
            try: arq.write_bytes(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=25).read())
            except Exception as e:
                print('parou:', e); saida.write_text(json.dumps(res)); sys.exit(1)
            time.sleep(random.uniform(3, 9))
        notas.append(nota(Image.open(arq)))
    res[str(cod)] = int(np.argmax(notas)); print(cod, [round(n, 2) for n in notas], '->', res[str(cod)], flush=True)
    saida.write_text(json.dumps(res, indent=0))

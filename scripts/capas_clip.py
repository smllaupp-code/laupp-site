"""Escolhe a capa de cada imovel com CLIP local (zero-shot), sem rede para as fotos ja baixadas.
Entrada: F:/ClaudeTmp/redesign/cards_urls.json (5 fotos do cartao, de capas_auto.py) e, opcional, galerias.json (todas as fotos, de capas_galeria.py).
Fotos novas sao baixadas de 1 em 1 com pausa aleatoria de 3 a 9 s (anti-ban); para no primeiro erro HTTP.
Saida: src/lib/capas_auto.json {codigo: id12 da foto escolhida} (id12 = 12 ultimos hex do id da imagem; apoio.ts procura em fotos[]).
19/12/2026 v4 (Design): banheiro, garagem, tela, escuro e marca d'agua eliminam; vazio, fachada e corredor perdem de qualquer foto mobiliada.
Uso: Ferramentas/ClipCapas/venv/Scripts/python.exe -I scripts/capas_clip.py [detalhe] [baixar]"""
import json, re, sys, time, random, urllib.request
from pathlib import Path
import numpy as np, torch
from PIL import Image
import open_clip
raiz = Path(__file__).resolve().parent.parent
saida = raiz / 'src' / 'lib' / 'capas_auto.json'
base = Path('F:/ClaudeTmp/redesign'); cache = base / 'fotos'
cards = json.loads((base / 'cards_urls.json').read_text())
galerias = json.loads((base / 'galerias.json').read_text()) if (base / 'galerias.json').exists() else {}
detalhe = 'detalhe' in sys.argv; baixar = 'baixar' in sys.argv
rot = {
 'a photo of a furnished living room with sofa and table': 1.0,
 'a photo of a balcony with a view of the ocean and the beach': 1.0,
 'a photo of a furnished bedroom with a bed': 0.8,
 'a photo of a dining room with furniture': 0.7,
 'a photo of a building swimming pool and leisure area': 0.6,
 'a photo of a kitchen': 0.15,
 'a photo of an empty room with bare walls and bare floor': -0.3,
 'a photo of the exterior facade of a building seen from the street': -0.4,
 'a photo of a house exterior with a gate': -0.7,
 'a photo of a hallway or corridor': -0.5,
 'a photo of a bathroom with toilet and sink': -2.0,
 'a photo of an empty backyard or garden': -0.5,
 'a photo of a window covered by a protective net or metal grille': -1.5,
 'a photo of a very dark scene at night': -1.5,
 'a photo with a large text watermark': -0.8,
 'a photo of a garage or parking lot': -1.5,
 'an aerial view of a city with many buildings': -0.5,
}
textos = list(rot); pesos = np.array(list(rot.values()), dtype=np.float32)
modelo, _, prep = open_clip.create_model_and_transforms('ViT-B-32', pretrained='laion2b_s34b_b79k'); modelo.eval(); tok = open_clip.get_tokenizer('ViT-B-32')
with torch.no_grad():
    te = modelo.encode_text(tok(textos)); te = te / te.norm(dim=-1, keepdim=True)
def id12(u):
    m = re.search(r'([0-9a-f]{12})/w=', u); return m.group(1) if m else None
indice = {}
for f in cache.glob('*.jpg'):
    m = re.search(r'_([0-9a-f]{12})_w_', f.name)
    if m: indice[m.group(1)] = f
cp = base / 'clip_probs.json'
probs = json.loads(cp.read_text()) if cp.exists() and json.loads(cp.read_text()).get('_rot') == textos else {'_rot': textos}
def prob(i):
    if i in probs: return np.array(probs[i], dtype=np.float32)
    im = Image.open(indice[i]).convert('RGB')
    with torch.no_grad():
        ie = modelo.encode_image(prep(im).unsqueeze(0)); ie = ie / ie.norm(dim=-1, keepdim=True)
        p = (100 * ie @ te.T).softmax(-1)[0].numpy()
    a = np.asarray(im.resize((160, 120)).convert('L'), dtype=np.float32)
    lap = a[1:-1, 1:-1] * 4 - a[:-2, 1:-1] - a[2:, 1:-1] - a[1:-1, :-2] - a[1:-1, 2:]
    probs[i] = [float(x) for x in p] + [min(float(lap.var()) / 250.0, 1.0)]
    return np.array(probs[i], dtype=np.float32)
def nota(i):
    v = prob(i); return float((v[:-1] * pesos).sum()) + 0.15 * float(v[-1]), textos[int(v[:-1].argmax())][13:48]
def baixa(u):
    arq = cache / (re.sub(r'\W', '_', u)[-60:] + '.jpg')
    try: arq.write_bytes(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=25).read())
    except Exception as e:
        print('parou:', e); cp.write_text(json.dumps(probs)); sys.exit(1)
    m = re.search(r'_([0-9a-f]{12})_w_', arq.name); indice[m.group(1)] = arq
    time.sleep(random.uniform(3, 9))
# 19/12 (Design): fotos banidas na mao (marca d'agua de terceiro, portao, fachada de casa antiga)
BANIDAS = {'2224': ['dced21000200'], '2260': ['772d96f55300'], '2217': ['581a0fe4ab00']}
res = {}; fracos = []
LIMIAR = 0.45
for cod, urls in cards.items():
    cand = {}
    for u in urls:
        i = id12(u)
        if i and i not in cand: cand[i] = u
    extras = 0  # galeria: so as 8 primeiras fotos novas (depois dela a pagina mostra imoveis relacionados)
    for u in galerias.get(cod, []):
        i = id12(u)
        if i and i not in cand and extras < 8: cand[i] = u; extras += 1
    ns = {}
    for i, u in cand.items():
        if i not in indice:
            if not baixar: continue
            baixa(re.sub(r'w=\d+,h=\d+', 'w=480,h=360', u))
        ns[i] = nota(i)
    if not ns: continue
    ns = {k: v for k, v in ns.items() if k not in BANIDAS.get(cod, [])} or ns
    melhor = max(ns, key=lambda k: ns[k][0]); res[cod] = melhor
    if ns[melhor][0] < LIMIAR: fracos.append(cod)
    if detalhe: print(cod, melhor, round(ns[melhor][0], 2), ns[melhor][1], len(ns), flush=True)
saida.write_text(json.dumps(res, indent=0)); cp.write_text(json.dumps(probs))
(base / 'capas_fracas.json').write_text(json.dumps(fracos)); print('gravado', len(res), 'fracos', len(fracos))

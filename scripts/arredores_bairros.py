# Comércios e serviços perto de cada bairro da ORLA + distância até a praia, pré-calculados (09/11/2026).
# Fonte: OpenStreetMap via Overpass API. © colaboradores do OpenStreetMap (ODbL).
# Regra anti-ban do Samuel: NO MÁXIMO 1 consulta por bairro, fila única, pausa aleatória de 10 a 20 s entre consultas,
# para no 1º 429/403/5xx (ou erro de execução do Overpass). Cada bairro fica salvo em disco (cache) e o script retoma
# de onde parou. Centro do bairro = src/lib/bairros_coord.json (centro APROXIMADO do bairro, nunca de imóvel).
# Orla = Av. Presidente Castelo Branco (site_lauppimovel/public/lancamentos/geo/orla.json, Overpass de 28/09/2026).
# Uso: python -I scripts/arredores_bairros.py          (consulta só o que falta no cache e gera o JSON)
#      python -I scripts/arredores_bairros.py --so-gerar (não consulta nada; só remonta o JSON a partir do cache)
import json
import math
import random
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CACHE = RAIZ.parent / "lab_dados" / "osm_arredores"
SAIDA = RAIZ / "src" / "data" / "arredores_bairros.json"
COORDS = json.loads((RAIZ / "src" / "lib" / "bairros_coord.json").read_text(encoding="utf-8"))
ORLA_ARQ = RAIZ.parent.parent / "site_lauppimovel" / "public" / "lancamentos" / "geo" / "orla.json"
ORLA = json.loads(ORLA_ARQ.read_text(encoding="utf-8"))["linhas"]
ENDPOINT = "https://overpass-api.de/api/interpreter"
UA = "laupp-site/1.0 (corretor.laupp@gmail.com; guia de bairro, 1 consulta por bairro)"

# Os 12 bairros da orla, na ordem leste → oeste (mesma lista de src/lib/bairros.ts).
BAIRROS = [
    ("canto-do-forte", "Canto do Forte"), ("boqueirao", "Boqueirão"), ("guilhermina", "Guilhermina"),
    ("aviacao", "Aviação"), ("vila-tupi", "Vila Tupi"), ("cidade-ocian", "Cidade Ocian"),
    ("vila-mirim", "Vila Mirim"), ("maracana", "Maracanã"), ("vila-caicara", "Vila Caiçara"),
    ("jardim-real", "Real"), ("florida", "Flórida"), ("solemar", "Solemar"),
]

# Categoria → (raio de busca em metros, filtros Overpass).
PERTO, SAUDE, SHOPPING = 1200, 4000, 6000
CATEGORIAS = {
    "supermercado": (PERTO, ['["shop"="supermarket"]']),
    "farmacia": (PERTO, ['["amenity"="pharmacy"]']),
    "padaria": (PERTO, ['["shop"="bakery"]']),
    "escola": (PERTO, ['["amenity"="school"]']),
    "banco": (PERTO, ['["amenity"="bank"]']),
    "saude": (SAUDE, ['["amenity"="hospital"]', '["amenity"="clinic"]', '["healthcare"="hospital"]']),
    "shopping": (SHOPPING, ['["shop"="mall"]']),
}
# Clínica só entra como "pronto atendimento" se o nome disser (UPA, pronto-socorro, hospital, AME).
NOME_PRONTO = re.compile(r"\b(UPA|pronto|hospital|AME|santa casa|PS)\b", re.I)
MAX_ITENS = 5


def metros(a: tuple[float, float], b: tuple[float, float]) -> float:
    """Haversine em metros."""
    r = 6371000.0
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def ate_orla(p: tuple[float, float]) -> float:
    """Menor distância (m) do ponto até a linha da orla (projeção local equiretangular, erro < 1% nessa escala)."""
    kx = 111320.0 * math.cos(math.radians(p[0]))
    ky = 110540.0
    melhor = float("inf")
    for linha in ORLA:
        for (a, b) in zip(linha, linha[1:]):
            ax, ay = (a[1] - p[1]) * kx, (a[0] - p[0]) * ky
            bx, by = (b[1] - p[1]) * kx, (b[0] - p[0]) * ky
            dx, dy = bx - ax, by - ay
            t = 0.0 if dx == dy == 0 else max(0.0, min(1.0, -(ax * dx + ay * dy) / (dx * dx + dy * dy)))
            melhor = min(melhor, math.hypot(ax + t * dx, ay + t * dy))
    return melhor


def consulta(lat: float, lon: float) -> str:
    partes = [f"nwr(around:{raio},{lat},{lon}){f};" for raio, filtros in CATEGORIAS.values() for f in filtros]
    return f"[out:json][timeout:90];({''.join(partes)});out center tags;"


def categoria(tags: dict) -> str | None:
    if tags.get("shop") == "supermarket":
        return "supermercado"
    if tags.get("amenity") == "pharmacy":
        return "farmacia"
    if tags.get("shop") == "bakery":
        return "padaria"
    if tags.get("amenity") == "school":
        return "escola"
    if tags.get("amenity") == "bank":
        return "banco"
    if tags.get("shop") == "mall":
        return "shopping"
    if tags.get("amenity") == "hospital" or tags.get("healthcare") == "hospital":
        return "saude"
    if tags.get("amenity") == "clinic" and NOME_PRONTO.search(tags.get("name", "")):
        return "saude"
    return None


def montar_bairro(slug: str, nome: str, bruto: dict) -> dict:
    c = COORDS[slug]
    centro = (c["lat"], c["lon"])
    grupos: dict[str, list[dict]] = {k: [] for k in CATEGORIAS}
    vistos: set[tuple[str, int]] = set()
    for el in bruto.get("elements", []):
        tags = el.get("tags", {})
        cat = categoria(tags)
        ponto = (el.get("lat"), el.get("lon")) if "lat" in el else (el.get("center", {}).get("lat"), el.get("center", {}).get("lon"))
        if not cat or ponto[0] is None:
            continue
        d = metros(centro, ponto)
        if d > CATEGORIAS[cat][0]:
            continue
        nome_poi = (tags.get("name") or "").strip()
        chave = (cat, el["id"])
        if chave in vistos:
            continue
        vistos.add(chave)
        grupos[cat].append({"nome": nome_poi, "distancia_m": round(d / 10) * 10, "praia_m": round(ate_orla(ponto) / 10) * 10})
    categorias = {}
    for cat, itens in grupos.items():
        itens.sort(key=lambda x: x["distancia_m"])
        com_nome = [i for i in itens if i["nome"]]
        # Mesmo nome a menos de 150 m = mesmo lugar mapeado duas vezes (ponto + prédio).
        unicos: list[dict] = []
        for i in com_nome:
            if not any(u["nome"].lower() == i["nome"].lower() and abs(u["distancia_m"] - i["distancia_m"]) < 150 for u in unicos):
                unicos.append(i)
        categorias[cat] = {"raio_m": CATEGORIAS[cat][0], "total": len(itens), "itens": unicos[:MAX_ITENS]}
    return {
        "slug": slug,
        "nome": nome,
        "centro_tipo": c.get("tipo"),
        "distancia_orla_m": round(ate_orla(centro) / 10) * 10,
        "categorias": categorias,
        "consultado_em": bruto.get("_consultado_em"),
    }


def baixar(slug: str) -> bool:
    c = COORDS[slug]
    dados = urllib.parse.urlencode({"data": consulta(c["lat"], c["lon"])}).encode()
    req = urllib.request.Request(ENDPOINT, data=dados, headers={"User-Agent": UA, "Accept": "application/json"})
    try:
        corpo = urllib.request.urlopen(req, timeout=120).read()
    except urllib.error.HTTPError as e:
        print("PAROU", slug, "HTTP", e.code, flush=True)
        return False
    except (urllib.error.URLError, TimeoutError) as e:
        print("PAROU", slug, "rede", e, flush=True)
        return False
    j = json.loads(corpo)
    if "runtime error" in (j.get("remark") or ""):
        print("PAROU", slug, "Overpass:", j["remark"][:200], flush=True)
        return False
    j["_consultado_em"] = date.today().isoformat()
    (CACHE / f"{slug}.json").write_text(json.dumps(j, ensure_ascii=False), encoding="utf-8")
    print(slug, len(j.get("elements", [])), "elementos", flush=True)
    return True


def gerar() -> None:
    saida = {
        "fonte": "© colaboradores do OpenStreetMap (ODbL), via Overpass API",
        "licenca": "https://www.openstreetmap.org/copyright",
        "metodo": "Centro aproximado do bairro (Nominatim/OSM) e busca num raio fixo por categoria; distância em linha reta. "
                  "Praia = linha da Av. Presidente Castelo Branco (orla). Não é o endereço de nenhum imóvel.",
        "bairros": {},
    }
    for slug, nome in BAIRROS:
        arq = CACHE / f"{slug}.json"
        if arq.exists():
            saida["bairros"][slug] = montar_bairro(slug, nome, json.loads(arq.read_text(encoding="utf-8")))
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(saida, ensure_ascii=False, indent=1), encoding="utf-8")
    print("gerado", SAIDA, len(saida["bairros"]), "bairros", flush=True)


def main() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    if "--so-gerar" not in sys.argv:
        feitas = 0
        for slug, _ in BAIRROS:
            if (CACHE / f"{slug}.json").exists():
                continue
            if feitas:
                time.sleep(random.uniform(10, 20))
            feitas += 1
            ok = baixar(slug)
            gerar()  # salva o progresso a cada bairro
            if not ok:
                break
        print("consultas feitas nesta rodada:", feitas, flush=True)
    gerar()


if __name__ == "__main__":
    main()

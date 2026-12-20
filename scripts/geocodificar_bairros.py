# Centro aproximado de cada bairro (NUNCA de um imóvel), pelo Nominatim do OpenStreetMap, UMA vez (resultado fica em
# src/lib/bairros_coord.json). Regra anti-ban: fila única, 10–20 s aleatório entre pedidos, para no 1º 403/429/5xx.
# Dados © colaboradores do OpenStreetMap (ODbL). Uso: python -I scripts/geocodificar_bairros.py
import json, random, re, sys, time, urllib.parse, urllib.request, urllib.error
from pathlib import Path
RAIZ = Path(__file__).resolve().parent.parent
ts = (RAIZ / "src" / "lib" / "bairros.ts").read_text(encoding="utf-8")
pares = re.findall(r"(?:orla|outro)\('([a-z0-9-]+)', '([^']+)'", ts) + [("vila-balnearia", "Vila Balneária")]
saida = RAIZ / "src" / "lib" / "bairros_coord.json"
res = json.loads(saida.read_text(encoding="utf-8")) if saida.exists() else {}
for n, (slug, nome) in enumerate(pares):
    if slug in res: continue
    if n: time.sleep(random.uniform(10, 20))
    q = urllib.parse.urlencode({"q": f"{nome}, Praia Grande, SP, Brasil", "format": "jsonv2", "limit": 1, "countrycodes": "br"})
    req = urllib.request.Request("https://nominatim.openstreetmap.org/search?" + q, headers={"User-Agent": "laupp-site/1.0 (corretor.laupp@gmail.com)", "Accept-Language": "pt-BR"})
    try:
        j = json.loads(urllib.request.urlopen(req, timeout=30).read())
    except urllib.error.HTTPError as e:
        print("PAROU", slug, e.code); break
    if j and "Praia Grande" in j[0].get("display_name", ""):
        res[slug] = {"lat": round(float(j[0]["lat"]), 4), "lon": round(float(j[0]["lon"]), 4), "tipo": j[0].get("type"), "nome_osm": j[0]["display_name"][:120]}
        print(slug, res[slug]["lat"], res[slug]["lon"], res[slug]["tipo"], flush=True)
    else:
        print(slug, "não achado", flush=True)
    saida.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
print("fim", len(res), "bairros")

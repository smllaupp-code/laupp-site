# TESTE DE PRIVACIDADE DINÂMICO (bloqueante): pega na API do ImobDeal o endereço REAL de cada imóvel publicado
# (rua, número, CEP, unidade, complemento, latitude) e procura no HTML da página do imóvel no site.
# Vale para quantos imóveis houver (hoje 11: 1058–1068). Ritmo do ImobDeal: 2–6 s aleatório entre chamadas.
# Uso: python -I tests/privacidade_api.py https://laupp.com.br     (ou https://laupp-site.pages.dev)
# Saída: tabela no terminal; código 1 se houver qualquer vazamento.
import json, random, re, sys, time, urllib.request, unicodedata

BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://laupp.com.br").rstrip("/")
H = {"x-tenant": "laupp", "User-Agent": "laupp-teste-privacidade/1.1"}


def get(url, hdr=None):
    req = urllib.request.Request(url, headers=hdr or {"User-Agent": "Mozilla/5.0 laupp-teste-privacidade/1.1"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode("utf-8")


def norm(s):
    return unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()


lista = json.loads(get("https://api.imobdeal.com.br/portal", H))["buildings"]
site_lista = get(f"{BASE}/imoveis")
falhas = []
print(f"{len(lista)} imóveis na API · site {BASE}")
for b in sorted(lista, key=lambda x: x["code"]):
    time.sleep(random.uniform(2, 6))
    d = json.loads(get(f"https://api.imobdeal.com.br/portal/building/{b['id']}", H))
    m = re.search(rf'/imovel/{b["code"]}-[^"#?]*', site_lista)
    if not m:
        falhas.append(f"{b['code']}: não está na lista do site")
        continue
    pg = get(BASE + m.group(0))
    pgn = norm(pg)
    rua = d.get("street") or ""
    achados = []
    if rua and norm(rua) in pgn:
        achados.append(f"rua '{rua}'")
    num = str(d.get("streetNumber") or "")
    if rua and num and re.search(re.escape(norm(rua)) + r"[ ,nº°o.]*" + re.escape(num) + r"\b", pgn):
        achados.append("rua + número")
    cep = re.sub(r"\D", "", str(d.get("zipCode") or ""))
    if len(cep) == 8 and re.search(cep[:5] + r"-?" + cep[5:], pg):
        achados.append("CEP")
    for k in ("unitLabel", "complement"):
        v = (d.get(k) or "").strip()
        if len(v) >= 3 and norm(v) in pgn:
            achados.append(f"{k} '{v}'")
    for k in ("latitude", "longitude"):
        v = d.get(k)
        if v not in (None, "") and str(v)[:7] in pg:
            achados.append(k)
    for campo in ("streetNumber", "zipCode", "unitLabel", "latitude", "captorPhone", "externalCode"):
        if f'"{campo}"' in pg:
            achados.append(f"campo {campo}")
    status = "VAZOU: " + ", ".join(achados) if achados else "ok"
    print(f"  {b['code']}  {status}  {m.group(0)[:70]}")
    if achados:
        falhas.append(f"{b['code']}: {', '.join(achados)}")

if falhas:
    print("\nFALHOU:\n- " + "\n- ".join(falhas))
    sys.exit(1)
print("\nPASSOU — nenhum endereço, CEP, unidade, complemento ou coordenada no HTML.")

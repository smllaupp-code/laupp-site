# Teste amostral dos 301 do Tecimob: todas as URLs de prioridade A + 30 aleatórias de B/C.
# Exige: 1 salto (301/302) até um destino que responde 200 (sem cadeia). Só GET no NOSSO site, pausa 1–2 s.
# Uso: python -I tests/teste_301.py https://laupp.com.br
import csv, random, sys, time, urllib.request, urllib.error
BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://laupp.com.br").rstrip("/")
CSV = r"D:\ProjetosClaude\Sistemas\site_laupp\docs\MAPA_301_TECIMOB.csv"
class SemSeguir(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None
abrir = urllib.request.build_opener(SemSeguir)
def pedir(url):
    try:
        r = abrir.open(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 laupp-teste-301/1.0"}), timeout=30)
        return r.status, None
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Location")
linhas = list(csv.DictReader(open(CSV, encoding="utf-8-sig"), delimiter=";"))
random.seed(611)
amostra = [l for l in linhas if l["prioridade"] == "A"] + random.sample([l for l in linhas if l["prioridade"] != "A"], 30)
falhas, n = [], 0
for l in amostra:
    caminho = "/" + l["url_antiga"].split("/", 3)[3] if l["url_antiga"].count("/") >= 3 else "/"
    st, loc = pedir(BASE + caminho)
    if st == 200 and l["url_nova_sugerida"].split("#")[0].rstrip("/") in (caminho.rstrip("/"), ""):  # mesma URL no site novo
        n += 1; continue
    if st not in (301, 302) or not loc:
        falhas.append(f"{caminho} → {st} (esperado 301)"); continue
    destino = loc if loc.startswith("http") else BASE + loc
    st2, loc2 = pedir(destino)
    if st2 != 200:
        falhas.append(f"{caminho} → {loc} → {st2} {loc2 or ''} (cadeia ou destino sem 200)")
    else:
        n += 1
    time.sleep(random.uniform(1, 2))
print(f"{len(amostra)} testadas ({sum(1 for l in amostra if l['prioridade']=='A')} A + 30 B/C) · ok {n} · falhas {len(falhas)}")
for f in falhas: print(" -", f)
sys.exit(1 if falhas else 0)

"""Baixa UMA vez /portal e o detalhe de cada imóvel (um por vez, pausa 2-6 s) para desenvolver offline.
Regra do suporte ImobDeal: poucas chamadas, sem lote agressivo. Rodar só quando precisar atualizar a amostra."""
import json, random, time, urllib.request, pathlib, sys
BASE = "https://api.imobdeal.com.br"
H = {"x-tenant": "laupp", "accept": "application/json", "user-agent": "laupp-site-dev/0.1"}
out = pathlib.Path(__file__).parent
def get(path):
    req = urllib.request.Request(BASE + path, headers=H)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return e.code, None
st, portal = get("/portal")
print("portal", st, len((portal or {}).get("buildings", [])))
if st != 200: sys.exit(1)
(out / "portal.json").write_text(json.dumps(portal, ensure_ascii=False, indent=1), encoding="utf-8")
det = {}
for b in portal["buildings"]:
    time.sleep(random.uniform(2, 6))
    st, d = get(f"/portal/building/{b['id']}")
    print("detalhe", b["code"], st)
    if st != 200: break
    det[b["id"]] = d
(out / "detalhes.json").write_text(json.dumps(det, ensure_ascii=False, indent=1), encoding="utf-8")

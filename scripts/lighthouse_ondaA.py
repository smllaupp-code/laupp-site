# Lighthouse 13.6.0 local (npx, cache em D:), celular e computador, com nova tentativa quando o Chrome 156 falha
# --skip-audits=bf-cache: o teste de voltar/avançar do Lighthouse 13.6 + Chrome 156 gera CHROME_INTERSTITIAL_ERROR na página do imóvel (06/11).
# (NO_NAVSTART / TRACING_ALREADY_STARTED). Chrome próprio na porta 9611, perfil temporário em D:.
# Uso: python -I scripts/lighthouse_prod.py https://laupp.com.br /imovel/1066-... D:\...\docs\integracao_lighthouse
import json, os, subprocess, sys, time
base, imovel, saida = sys.argv[1].rstrip("/"), sys.argv[2], sys.argv[3]
os.makedirs(saida, exist_ok=True)
tmp = r"D:\ProjetosClaude\Sistemas\site_laupp\app\.lh_tmp"; os.makedirs(tmp, exist_ok=True)
env = {**os.environ, "npm_config_cache": r"D:\ProjetosClaude\Ferramentas\_npm_cache", "TEMP": tmp, "TMP": tmp}
for nome, cam in (("home", "/"), ("lista", "/imoveis"), ("imovel", imovel)):
    for disp in ("mobile", "desktop"):
        arq = os.path.join(saida, f"{nome}_{disp}")
        for tentativa in range(1, 13):
            cmd = ["npx.cmd", "-y", "--ignore-scripts", "lighthouse@13.6.0", base + cam, "--port=9611", "--quiet", "--skip-audits=bf-cache", "--output=json", "--output=html",
                   f"--output-path={arq}", "--chrome-flags=--headless=new --disable-gpu",
                   "--only-categories=performance,accessibility,best-practices,seo"] + (["--preset=desktop"] if disp == "desktop" else [])
            subprocess.run(cmd, env=env, capture_output=True, timeout=240)
            try:
                d = json.load(open(arq + ".report.json", encoding="utf-8"))
                if not d.get("runtimeError") and d["categories"]["performance"]["score"] is not None: break
            except Exception:
                pass
            time.sleep(5)
        d = json.load(open(arq + ".report.json", encoding="utf-8"))
        c = {k: round((v["score"] or 0) * 100) for k, v in d["categories"].items()}
        a = d["audits"]
        print(nome, disp, f"tentativas={tentativa}", c, "LCP", a["largest-contentful-paint"].get("displayValue"), "CLS", a["cumulative-layout-shift"].get("displayValue"),
              "TBT", a["total-blocking-time"].get("displayValue"), "peso", a["total-byte-weight"].get("displayValue"), flush=True)
        time.sleep(3)

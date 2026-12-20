#!/usr/bin/env bash
# Lighthouse 13.6.0 via npx (cache em D:) — celular e computador, home e um imóvel.
# (O 13.5.0 do Ferramentas\kit_design falha com NO_NAVSTART no Chrome 156.)
# Chrome próprio na porta 9611 (fora das portas das sessões logadas), perfil temporário em D:.
set -u
export npm_config_cache='D:\ProjetosClaude\Ferramentas\_npm_cache'
export TEMP='D:ProjetosClaudeSistemassite_laupppp.lh_tmp'
export TMP="$TEMP"
OUT=/d/ProjetosClaude/Sistemas/site_laupp/docs/integracao_lighthouse
BASE=${1:-https://laupp-site.pages.dev}
IMOVEL=${2:-/imovel/1058-apartamento-mobiliado-frente-mar-2-quartos-aviacao-praia-grande}
mkdir -p "$OUT" /d/ProjetosClaude/Sistemas/site_laupp/app/.lh_tmp
for alvo in "home|/" "imovel|$IMOVEL"; do
  nome=${alvo%%|*}; cam=${alvo#*|}
  for disp in mobile desktop; do
    extra=""; [ "$disp" = desktop ] && extra="--preset=desktop"
    for tentativa in 1 2 3 4 5 6 7 8 9 10 11 12; do  # Chrome 156 + LH 13.6 às vezes dá NO_NAVSTART no celular: tenta de novo (até 8x)
      npx -y --ignore-scripts lighthouse@13.6.0 "$BASE$cam" $extra --port=9611 --quiet --output=json --output=html         --output-path="$OUT/${nome}_${disp}" --chrome-flags="--headless=new --disable-gpu --disable-background-timer-throttling --disable-renderer-backgrounding"         --only-categories=performance,accessibility,best-practices,seo >/dev/null 2>&1
      python -c "import json,sys;d=json.load(open(r'D:/ProjetosClaude/Sistemas/site_laupp/docs/integracao_lighthouse/${nome}_${disp}.report.json',encoding='utf-8'));sys.exit(0 if not d.get('runtimeError') else 1)" && break
      sleep 5
    done
    python -c "
import json
d=json.load(open(r'D:/ProjetosClaude/Sistemas/site_laupp/docs/integracao_lighthouse/${nome}_${disp}.report.json',encoding='utf-8'))
c=d['categories']; a=d['audits']
print('$nome $disp', {k:round((v['score'] or 0)*100) for k,v in c.items()}, 'LCP', a['largest-contentful-paint'].get('displayValue'), 'CLS', a['cumulative-layout-shift'].get('displayValue'), 'TBT', a['total-blocking-time'].get('displayValue'), 'TTFB', a['server-response-time'].get('displayValue'))
"
    sleep 3
  done
done

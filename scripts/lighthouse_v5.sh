#!/usr/bin/env bash
# Lighthouse 13.6.0 mobile, 1 por vez, porta 9611 (fora das portas das sessões), nas 3 páginas principais da prévia v5.
set -u
export npm_config_cache='D:\ProjetosClaude\Ferramentas\_npm_cache'
OUT=/d/ProjetosClaude/Sistemas/site_laupp/docs/v5_lighthouse
mkdir -p "$OUT" /d/ProjetosClaude/Sistemas/site_laupp/app/.lh_tmp
export TEMP='D:\ProjetosClaude\Sistemas\site_laupp\app\.lh_tmp'; export TMP="$TEMP"
BASE=${1:-https://laupp-site-preview.pages.dev}
for alvo in "home|/" "lista|/imoveis" "ficha|/imovel/1067-apartamento-1-quarto-vista-mar-vila-balnearia"; do
  nome=${alvo%%|*}; cam=${alvo#*|}
  for t in 1 2 3 4; do
    npx -y --ignore-scripts lighthouse@13.6.0 "$BASE$cam" --port=9611 --quiet --output=json --output-path="$OUT/${nome}_mobile.json" \
      --chrome-flags="--headless=new --disable-gpu" --only-categories=performance,accessibility,best-practices,seo >/dev/null 2>&1
    python -c "import json,sys;d=json.load(open(r'D:/ProjetosClaude/Sistemas/site_laupp/docs/v5_lighthouse/${nome}_mobile.json',encoding='utf-8'));sys.exit(0 if not d.get('runtimeError') else 1)" 2>/dev/null && break
    sleep 5
  done
done
echo fim > "$OUT/fim.txt"

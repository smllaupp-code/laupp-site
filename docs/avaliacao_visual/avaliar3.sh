#!/bin/bash
# uso: avaliar3.sh <tag> : prints + 24 imagens + 3 chamadas do Neon (regua congelada) em sequencia; mediana em eval_<tag>/MEDIANA.md
cd F:/ClaudeTmp/direcao_visual/cp; TAG=$1
./avaliar.sh $TAG >/dev/null 2>&1 &
wait
cd eval_$TAG
for n in 2 3; do pwsh -NoProfile -File D:/ProjetosClaude/Ferramentas/bin/agy-tarefa.ps1 . "$(cat ../PROMPT_NEON_CONGELADO.md)" -Modelo gemini-4-neon -Modo plan -Timeout 540 2>&1 | tail -1; sleep 8; done
cd ..; python mediana.py eval_$TAG > eval_$TAG/MEDIANA.md; cat eval_$TAG/MEDIANA.md

#!/bin/bash
# uso: avaliar.sh <tag> ; tira prints locais, monta pasta evalN com 24 imagens e chama o Neon com o prompt congelado
cd F:/ClaudeTmp/direcao_visual/cp; TAG=$1
python shotlocal.py $TAG home= lista=imoveis ficha=imovel/1065-apartamento-2-quartos-guilhermina || exit 1
rm -rf eval_$TAG; mkdir eval_$TAG
python - <<PY
from PIL import Image
for t in ('desktop','tablet','iphone','android'):
    for p in ('home','lista','ficha'):
        for s,src in (('paris',f'paris_{p}_{t}.png' if p!='home' else f'paris_{t}.png'),('laupp',f'$TAG'+f'_{p}_{t}.png')):
            im=Image.open(src).convert('RGB'); r=min(1,(1100 if t=='desktop' else 820)/im.width); im=im.resize((int(im.width*r),int(im.height*r))); im.save(f'eval_$TAG/{s}_{p}_{t}.webp','WEBP',quality=72)
PY
cd eval_$TAG; pwsh -NoProfile -File D:/ProjetosClaude/Ferramentas/bin/agy-tarefa.ps1 . "$(cat ../PROMPT_NEON_CONGELADO.md)" -Modelo gemini-4-neon -Modo plan -Timeout 295 2>&1 | tail -1

# Publicação em produção do B2 (preparado por Laupp_Core, 20/12/2026)

**Só publicar depois do 1º run do workflow `snapshot` com sucesso (objetos novos no R2 `laupp-site-snapshots`).** Condição da imob8.

## Antes (backup)
- Deploy de produção atual do Pages `laupp-site` (para rollback): **43340f84-8f03-4014-90a5-f1190fc71a5a** (https://43340f84.laupp-site.pages.dev, commit 42330e2, ~12 h antes de 20/12/2026 09h). Anterior: 49bea182-f0fd-418c-a327-de3f21daa5c8.
- Código a publicar: tag git `pre-b2-producao-2026-12-20` (= cffc150, ramo laupp-core-visual-cp).

## Publicar
1. `cd F:\Opencode\00-Projetos\_wt_laupp_visual && LAUPP_SNAPSHOT=1 node scripts/publicar_teste.mjs --producao` (gitleaks roda antes).
2. Logo depois, `workflow_dispatch` do `snapshot` (mesmo build, mesmos hashes de /_astro) e conferir `curl -sI "https://laupp.com.br/imoveis?r=$RANDOM"` → `X-Laupp-Snapshot: HIT`.
3. `python F:\ClaudeTmp\carga200.py https://laupp.com.br 200` (ou a pasta da skill medir-1102-previa-site) → 200×200.

## Rollback (qualquer um)
- Mais rápido: Cloudflare Pages > laupp-site > Deployments > deploy **43340f84** > "Rollback to this deployment".
- Ou publicar de novo sem `LAUPP_SNAPSHOT=1` (tira o binding; o gancho devolve null e o site renderiza como antes).
- Se o Actions parar: nada a fazer, snapshot com mais de 30 min é ignorado e a página renderiza ao vivo.

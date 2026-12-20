# B2: HTML pré-renderizado no R2 (feito por Claude, sessão Laupp_Core, 20/12/2026)

**Por quê:** conta Cloudflare Free = 10 ms de CPU; render de `/`, `/imoveis`, `/bairro/*`, `/comparar`, `/favoritos` ≈ 220 ms. Quando o cache de borda erra, dá 1102/503.

**Como funciona**
1. GitHub Actions (`.github/workflows/snapshot.yml`, a cada 10 min) faz o build, sobe `astro preview` com as variáveis de produção + `SNAPSHOT_RENDER=1` (HTML indexável mesmo em localhost) e roda `scripts/snapshot_render.mjs`.
2. O script baixa cada página (UA `laupp-snapshot/1`, pausa 1–3 s), valida (200, `<h1`, ≥ 5 KB, sem texto de erro, sem noindex indevido) e sobe para o R2 `laupp-site-snapshots` na chave `v1/<caminho>.html` (`v1/index.html`, `v1/imoveis/pagina-2.html`, `v1/bairro/<slug>.html`). Página que falha mantém a cópia anterior.
3. `src/middleware.ts`: GET, host oficial ou `*.pages.dev`, sem cookie `laupp_sessao`/`laupp_link_teste`/`laupp_ver`, depois dos redirects, da cortina e do cache da borda e **antes de renderizar**, pergunta a `src/lib/snapshot.ts`. Se há objeto: 200 com `X-Laupp-Snapshot: HIT`, ETag (304 em If-None-Match), `s-maxage=60`, e os mesmos cabeçalhos de segurança/noindex do fluxo normal (função `finalizar`). Se não há binding, objeto ou der erro: renderiza como antes.
4. A chave ignora parâmetros que não mudam o conteúdo (`?r=`, `utm_*`); só `?pagina=N` válido conta. Parâmetros que mudam o conteúdo (filtros, `?c=`, `?q=`, `?tag=`...) = não elegível = render normal.

**Ligar** (ordem; infra é com o Chaveiro)
1. Criar o bucket R2 `laupp-site-snapshots` (conta Cloudflare; R2 precisa estar habilitado no plano).
2. Token de API só com R2 (Object Read & Write) + Account ID → secrets do repositório `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`. Variáveis públicas do repositório: `TURNSTILE_SITE_KEY`, `CF_WA_TOKEN`, `INDEXNOW_KEY`.
3. Repositório GitHub com este código (hoje só existe o worktree local) e o workflow ativo; rodar 1x por `workflow_dispatch` e conferir os objetos no bucket.
4. Publicar a prévia com `LAUPP_SNAPSHOT=1 node scripts/publicar_teste.mjs --previa` (adiciona `r2_buckets` binding `SNAPSHOT` ao `.deploy/wrangler.jsonc`; sem a variável nada muda). Conferir `curl -I https://.../imoveis?r=123` → `X-Laupp-Snapshot: HIT`.

**Cuidado de versão:** o HTML aponta para `/_astro/<hash>`. O snapshot tem de ser gerado do MESMO commit que está no ar. Depois de cada deploy, rodar o workflow (`workflow_dispatch`) logo em seguida; nos minutos entre o deploy e o próximo snapshot, uma página antiga pode apontar para CSS/JS de hash velho. Se isso incomodar: trocar `v1` por `v2` em `PREFIXO_CHAVE` (snapshot.ts) e `chaveDeRota` (script) a cada deploy e rodar o workflow antes de ligar o novo código.

**Rollback:** (a) mais rápido: publicar sem `LAUPP_SNAPSHOT=1` ou tirar o binding `SNAPSHOT` do projeto Pages; o gancho devolve null e o site renderiza como hoje. (b) apagar o bloco "B2" do `src/middleware.ts` (+ `bindingSnapshot`/import). `finalizar()` pode ficar (é o mesmo código de antes, movido). (c) desativar o workflow.

**Testes:** `node --test tests/snapshot.test.ts`. Gerar sem subir: `BASE_URL=http://localhost:4321 node scripts/snapshot_render.mjs --so-gerar` (grava em `snap/`, ignorado pelo git).

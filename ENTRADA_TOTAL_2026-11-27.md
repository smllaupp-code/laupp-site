# Entrada x valor total dos lançamentos do CRM (27/11/2026, v2 após revisão independente)

Ordem do Samuel. O ImobDeal vai regravar o campo **valor** de cerca de 90 unidades de lançamento: hoje ele guarda a ENTRADA
(convenção antiga), depois vai guardar o VALOR TOTAL (convenção nova). A entrada continua na frase "Condições: entrada de R$ ..."
da descrição. O site decide sozinho, **por empreendimento**, em qual convenção está. Não depende de todas as unidades
serem regravadas de uma vez. Nada foi publicado.

v2 (mesma noite): revisão independente "GO COM CORREÇÕES" (`auditoria_site_completa_2026-11-27/REVISAO_INDEPENDENTE_entrada_total_onda2.md`).
Corrigidos ALTO-1/2/3 e MÉDIOS a-d. Testes com textos REAIS do dump: `tests/lanc_entrada_total_v2.test.mjs`.

## De onde sai cada número

- **Unidade de referência** = a unidade do grupo com o MENOR preço no CRM. A descrição lida (DetalheGrupo.descricao) é a dela.
- `decidirValorLanc(preco, descricao)` em `src/lib/lanc_grupos.ts` (função pura) devolve `{ convencaoValor, entrada, total }`.
- Antes de qualquer regex o texto é normalizado: `texto.replace(/\s+/g, ' ')` (espaços e quebras viram um espaço; sem caso lento).

### Frases que o site lê (regex exatas, sem diferenciar maiúscula/minúscula)

`VALOR` = `R\$\s?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)`

| O quê | Regex | Exemplos reais aceitos |
|---|---|---|
| Valor total | `valor\s+total(?:\s+da\s+unidade(?:\s+de\s+refer[êe]ncia)?)?\s*(?:é\|e\|de\|:)?\s*(?:de\s+)?VALOR`; se não achar, `\btotal\s+de\s+VALOR` | "o valor total é R$ 525.000" · "o valor total da unidade de referência é R$ 480.117" · "total de R$ 525.000" |
| Entrada | `entrada\s*(?:\([^)]{1,20}\)\s*)?(?:de\|:)?\s*VALOR`; se não achar, `VALOR\s+de\s+entrada\b` | "Condições: entrada de R$ 52.500" · "entrada (ato) de R$ 106.605" · "R$ 53.500 de entrada" |
| Mensais | `(\d{1,3})\s+(?:parcelas?\s+)?mensa(?:l\|is)\s+de\s+VALOR` | "18 mensais de R$ 2.917" |
| Anuais | `(\d{1,3})\s+(?:parcelas?\s+\|intermedi[áa]rias?\s+)?anua(?:l\|is)\s+de\s+VALOR` | "1 anual de R$ 15.750" |
| Chaves | `VALOR\s+(?:nas\|na\s+entrega\s+das)\s+chaves` | "R$ 21.000 nas chaves" · "R$ 23.000 na entrega das chaves" |
| Saldo | `saldo(?:\s+(?:banc[áa]rio\|financiado\|direto\|final))?\s*(?:de\|:)?\s*VALOR` | "saldo de R$ 383.250" |

Faixas: valor total fora de R$ 50 mil a R$ 50 milhões é descartado (lixo). Entrada/parcelas: maior que 0 e até R$ 50 milhões.
"entrada de R$ a combinar" não tem número: conta como "sem frase". Não lidos (de propósito): "sai por R$ 535 mil", "uma anual de".

### Marcadores (`lerMarcador`)

Regex: `valor\s+anunciado\s+(?:é|e)\s+o\s+(?:valor\s+)?(da\s+entrada|total)\b`

| Marcador na descrição | Significa |
|---|---|
| "O valor anunciado é o da entrada." (hoje, 94 de 109 descrições) | o valor do CRM é a ENTRADA |
| "O valor anunciado é o valor total." ou "O valor anunciado é o total." (**o ImobDeal grava ao regravar**) | o valor do CRM é o TOTAL |

### Regra de decisão (em ordem; o número que contradiz o marcador vence, porque na janela de regravação a descrição pode estar desatualizada)

1. Há entrada na frase:
   - preço do CRM >= 1,5 x entrada => **total** (entrada = a da frase; total = o da frase ou, sem ela, o preço do CRM).
   - senão, se o marcador diz "total" (contradição) => **desconhecida** (neutro).
   - senão => **entrada** (entrada = a da frase; total = o da frase ou nada).
2. Não há entrada na frase:
   - marcador "total" => **total** (entrada desconhecida; total = o da frase ou o preço do CRM).
   - há total na frase e preço >= 60% dele => **total** (entrada desconhecida).
   - marcador "entrada" => **entrada** (entrada = preço do CRM).
   - nada prova => **desconhecida**: rótulo neutro "A partir de R$ <preço>", sem afirmar entrada nem total.

### Tipologias, lista de apartamentos, teto

- 'entrada': "Entrada a partir de" com o menor preço da tipologia. Grupo MISTO: preço de unidade acima de 60% do total da
  referência (sem total lido: acima de 5 x a entrada) não é entrada e aparece "—" (`valorUnidade`, `tetoEntrada`).
- 'total': "A partir de" com o menor preço como TOTAL; entrada por tipologia = null. A "Entrada a partir de" do topo é só a
  entrada lida da frase da unidade de referência (nunca uma menor entrada calculada).
- 'desconhecida': "A partir de" e coluna "Valor", sem teto (nada é afirmado).
- Rótulos vêm de `rotulosValor(convencao)`.

### Ordenação

Lista de grupos: pela entrada (`entradaMin`); sem entrada, pelo valor do "A partir de" (`aPartirDe`).
Home: primeiro as entradas (do menor para o maior), depois os "A partir de". "Menor entrada do site" só aparece num item de entrada.
Empreendimento na convenção 'total' sem frase de entrada continua na home ("A partir de R$ total", `capaValorGrupo`).

## Antes / depois na tela

| Situação | Antes (no ar) | Depois |
|---|---|---|
| Antiga, com frase (preço 52.500, "entrada de R$ 52.500 ... valor total é R$ 525.000 ... anunciado é o da entrada") | Entrada a partir de R$ 52.500 · Valor total R$ 525.000 | Igual |
| Antiga "-ref" (palermo: preço 30.000, "valor total da unidade de referência é R$ 480.117") | Entrada a partir de R$ 30.000 (total não aparecia) | Entrada a partir de R$ 30.000 · Valor total a partir de R$ 480.117 |
| Regravada, frase "-ref" (ilha-da-madeira-iv: preço 710.700, "entrada (ato) de R$ 106.605") | **ERRADO:** Entrada a partir de R$ 710.700 | Entrada a partir de R$ 106.605 · Valor total a partir de R$ 710.700 |
| Regravada, "R$ 53.500 de entrada" (maina 86: preço 535.000) | **ERRADO:** Entrada a partir de R$ 535.000 | Entrada a partir de R$ 53.500 · Valor total a partir de R$ 535.000 |
| Total sem frase de entrada (costa-viva: preço 589.338 = total da frase) | **ERRADO:** Entrada a partir de R$ 589.338 | Valor total a partir de R$ 589.338; home "A partir de R$ 589.338"; barra "A partir de" |
| Marcador "O valor anunciado é o valor total", sem frase (preço 600.000) | **ERRADO:** Entrada a partir de R$ 600.000 | Valor total a partir de R$ 600.000 |
| Sem frase nem marcador (preço 70.000) | Entrada a partir de R$ 70.000 | A partir de R$ 70.000 (neutro); tabelas "A partir de" / "Valor" |
| Misto (ref 30.000 "-ref"; outra unidade já regravada 470.000) | Tipologia "Entrada a partir de R$ 470.000" (ERRADO) | "—" na coluna Entrada |

Simulador da ficha: total = `totalMin`, entrada = entrada da frase (ou `entradaMin`). FAQ/JSON-LD: "Entrada a partir de" = `entradaMin`;
`lowPrice`/Offer = `totalMin`; "menor entrada" vira "menor valor" fora da convenção entrada. Meta description: "entrada a partir de"
(entradaMin) + "valor total a partir de" (totalMin). Renda necessária: grupos do CRM não calculam (mostra "—").

## Conferência com o dump real (106+ unidades, 49 empreendimentos; script no scratchpad `tab.mjs`)

- 46 continuam 'entrada' com a MESMA entrada; 17 empreendimentos "-ref" passam a mostrar o total (antes não aparecia).
- costa-viva, francisco-de-goya, manoel-augusto-novais: 'total' antes e depois; agora continuam na home.
- Nenhum empreendimento caiu em 'desconhecida' (todos têm frase ou marcador).
- Simulação "tudo regravado" (preço = total da descrição): 119/120 unidades viram 'total'. A 120ª (atlantic-square-145) tem no
  CRM o texto "o valor total é R$ 799." (número truncado na descrição, defeito do cadastro): o total é descartado e o preço não muda.

## Fora do escopo (registrado, não mexido)

- /imoveis com o filtro "Na planta" (`src/lib/filtros.ts`, ordenação/faixa por preço): as unidades LANC entram com o preço cru do CRM;
  na janela de regravação entradas (52.500) e totais (535.000) se misturam como "preço". Defeito antigo, fora deste trabalho.
- atlantic-square-145: corrigir no CRM "o valor total é R$ 799" (deve ser o valor completo).

## Arquivos alterados

- `src/lib/lanc_grupos.ts`: regex v2 com texto normalizado, `lerMarcador`, convenção 'desconhecida', `decidirValorLanc` v2,
  `rotulosValor`, `valorUnidade`, teto 5x, `capaValorGrupo`, `GrupoLanc.aPartirDe`, ordem por `entradaMin ?? aPartirDe`.
- `src/lib/lanc_ficha_crm.ts`: FAQ e Offer usam "menor entrada"/"menor valor" conforme a convenção.
- `src/pages/lancamentos/ficha/[slug].astro`: cabeçalhos/nota/painel/fluxo pela convenção; "A partir de" neutro no topo e na barra.
- `src/pages/lancamentos/index.astro`: cartão com " · A partir de R$ X" quando não há entrada nem total.
- `src/pages/index.astro`: capas da home via `capaValorGrupo` (não somem mais), rótulo "A partir de", entradas primeiro.
- `src/lib/titulo_anuncio.ts` (Onda 2 baixos): tipo comparado pelo slug ("Sala comercial", "Galpão" sem quartos) e `noBairro` ("na Guilhermina").
- Testes: `tests/lanc_entrada_total.test.mjs` (casos 2 e 5 ajustados à regra neutra), `tests/lanc_entrada_total_v2.test.mjs` (novo, 11),
  `tests/lanc_upgrade.test.mjs` (1 caso ganha o marcador real), `tests/onda2_textos_a11y.test.mjs` (5 títulos com "na/no"), `package.json`.

Backups: `D:\ProjetosClaude\Sistemas\site_laupp\backups\entrada_total_antes_2026-11-27\` (v1) e `...\_v2\` (antes desta revisão).

## CORREÇÃO DA REVISÃO INDEPENDENTE (28/11/2026): ORDEM DA REGRAVAÇÃO
- A regravação NÃO pode parar no meio de um empreendimento: se a unidade de MENOR preço (a de referência) for regravada com o total e as outras ainda estiverem como entrada, ou o contrário, um total pode aparecer com o rótulo "Entrada" (ex. real: bela-ipanema com a unidade de 1 quarto regravada mostrava "Entrada a partir de R$ 555.475").
- Ordem segura (simulada em todos os estados intermediários dos 54 grupos, zero erros): por empreendimento, da MAIOR entrada para a MENOR, terminando cada empreendimento antes de passar ao próximo. Em cada descrição regravada: o marcador "O valor anunciado é o valor total." + a frase "Condições: entrada de R$ …" mantida.
- Deixar `atlantic-square-145` de fora até o total dele ser corrigido no CRM (está escrito como "R$ 799").
- Teto da coluna Entrada agora é max(0,6 × total, 2 × entrada) (entrada real alta, como R$ 335.300 do panorama-21, não vira "—").

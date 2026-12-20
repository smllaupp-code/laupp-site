# AGY_RESPOSTA
- status: OK
- modelo: gemini-4-neon | modo: plan | tempo: 187s
- pasta: F:\ClaudeTmp\direcao_visual\cp\rev4

---
Avaliação visual independente feita sobre as 16 capturas (descontando volume de 8 imóveis e qualidade/carregamento das fotos de teste). Nenhum arquivo foi editado.

---

### (1) Tabela de notas (0–10)

| Site | Tela / Arquivo | Aparelho | Nota | Principal gargalo visual |
| :--- | :--- | :--- | :---: | :--- |
| **Laupp** | [laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_home_desktop.webp) | Desktop 1440 | **7,5** | Cookies alto cobrindo card 1 sem hierarquia de botões + WhatsApp duplicado + contraste de labels |
| **Laupp** | [laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_home_tablet.webp) | Tablet 820×1180 | **7,5** | Cookies sobre texto dos cards 1 e 2 + WhatsApp duplicado + seta `<` apagada + H1 encostado nas bordas |
| **Laupp** | [laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_home_iphone.webp) | iPhone 390×844 | **5,5** | Cookies tapa inteiro o H2 "Imóveis em destaque" + WhatsApp verde duplicado + header apertado |
| **Laupp** | [laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_home_android.webp) | Android 412×915 | **6,0** | Cookies tapa topo do card 1 + WhatsApp verde duplicado cobrindo card 2 + H2 quebrado em 2 linhas |
| **Laupp** | [laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_lista_desktop.webp) | Desktop 1440 | **7,5** | Cookies cobre sidebar + faixa ociosa do select "Mais recentes" + WhatsApp duplicado + badges empilhados |
| **Laupp** | [laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_lista_tablet.webp) | Tablet 820×1180 | **4,5** | Barra fixa flutuando sobre cookies com cards vazando por baixo + "Ordenar" duplicado + eixo quebrado |
| **Laupp** | [laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_lista_iphone.webp) | iPhone 390×844 | **4,0** | Empilhamento triplo no rodapé (barra + cookies + FAB do WhatsApp colidindo com coração do card 2) |
| **Laupp** | [laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_lista_android.webp) | Android 412×915 | **4,5** | Barra fixa flutuando acima dos cookies com preço do card 2 esmagado por baixo + WhatsApp duplicado |
| **Laupp** | [laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_ficha_desktop.webp) | Desktop 1440 | **7,5** | Cookies cobre descrição + rótulos dourados sem contraste + preço com `,00` e sem `R$/m²` acima da dobra |
| **Laupp** | [laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_ficha_tablet.webp) | Tablet 820×1180 | **5,5** | Faixa de preço full-bleed colada na foto arredondada + zero CTA de conversão na ficha + buraco branco |
| **Laupp** | [laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_ficha_iphone.webp) | iPhone 390×844 | **4,5** | Barra fixa `WHATSAPP \| AGENDAR` flutua sobre cookies fatiando o texto + WhatsApp duplicado + `1 suíte` some |
| **Laupp** | [laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_ficha_android.webp) | Android 412×915 | **4,5** | Mesma barra fixa flutuando sobre cookies fatiando "Sobre o imóvel" + WhatsApp duplicado + `1 suíte` some |
| **Casa Paris** | [paris_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/paris_home_desktop.webp) | Desktop 1440 | **8,5** | Cookies cobre parte do card 1 + contraste baixo em "EM DESTAQUE" + FAB próximo da seta `>` |
| **Casa Paris** | [paris_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/paris_home_tablet.webp) | Tablet 820×1180 | **8,0** | Cookies cobre métricas do card 1 + texto da barra `# CÓDIGO` quebra em 2 linhas + "EM DESTAQUE" apagado |
| **Casa Paris** | [paris_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/paris_home_iphone.webp) | iPhone 390×844 | **7,0** | FAB do WhatsApp tampa "Ver todos →" + cookies tampa "Primeira linha" + palavra "Grande" órfã na 3ª linha |
| **Casa Paris** | [paris_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/paris_home_android.webp) | Android 412×915 | **7,5** | Cookies cobre topo do card 1 + FAB cobre badge do card 2 na borda + palavra "Grande" órfã + "EM DESTAQUE" fraco |

---

### (2) O que falta para 10 (por tela exata + correção CSS de 1 linha)

#### [laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_home_desktop.webp) — Nota 7,5
- **Banner de cookies em 2 linhas cobrindo o card 1 e com "Aceito"/"Recusar" idênticos (sem hierarquia):** `.cookie-banner { display: flex; align-items: center; gap: 12px; max-width: 640px; padding: 10px 16px; }` e `.cookie-btn-reject { background: transparent; color: #e2e8f0; border: 1px solid rgba(255,255,255,.35); }`
- **WhatsApp duplicado (botão no header + FAB verde flutuante):** `.whatsapp-fab { display: none; }` *(já existe "Fale comigo" fixo no header)*
- **Rótulos dourados dos selects (`Tipo de imóvel`, `Bairro`, `Quartos`, `Valor`) com baixo contraste no branco:** `.search-card label { color: #6e5822; font-weight: 600; }`
- **Texto "Todos os bairros" muito próximo da seta `v` do select:** `.search-card select { padding-right: 34px; text-overflow: ellipsis; }`
- **Vazio acima do botão "Ver 8 imóveis prontos" criando leve assimetria na caixa de busca:** `.search-submit { grid-column: 1 / -1; width: 100%; margin-top: 4px; }`

#### [laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_home_tablet.webp) — Nota 7,5
- **Banner de cookies tampa bairro/código do card 1 e invade o card 2 (e botões sem hierarquia):** `.cookie-banner { left: 16px; right: 16px; bottom: 12px; display: flex; align-items: center; justify-content: space-between; }`
- **WhatsApp duplicado (header + FAB verde encostando no card 2):** `.whatsapp-fab { display: none; }`
- **H1 "Imóveis em Praia Grande" quase encostando nas laterais do tablet:** `@media (max-width: 1024px) { .hero-title { font-size: clamp(2.4rem, 6vw, 3.25rem); padding-inline: 24px; } }`
- **Seta `<` apagada sobre a foto do card 1 enquanto `>` está opaca no card 2:** `.carousel-prev[disabled] { opacity: 0; pointer-events: none; }`
- **Contraste fraco nos rótulos dourados dos selects:** `.search-card label { color: #6e5822; font-weight: 600; }`

#### [laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_home_iphone.webp) — Nota 5,5
- **Banner de cookies cobre completamente o H2 "Imóveis em destaque":** `@media (max-width: 640px) { .hero { padding-bottom: 24px; min-height: auto; } }` e `.cookie-banner { padding: 8px 12px; font-size: 12px; }`
- **WhatsApp duplicado em verde forte (pílula verde sólida no header + FAB verde no rodapé):** `.whatsapp-fab { display: none; }`
- **Header apertado horizontalmente em 390px:** `@media (max-width: 480px) { .header-cta { padding: 8px 12px; font-size: 13px; background: transparent; color: #fff; border: 1px solid rgba(255,255,255,.35); } }`
- **Select "Todos os bairros" espremido contra o chevron `v`:** `.search-card select { padding-right: 28px; font-size: 14px; }`
- **Botões "Aceito" e "Recusar" sem hierarquia + rótulos dourados com baixo contraste:** `.cookie-btn-reject { background: transparent; color: #e2e8f0; border: 1px solid rgba(255,255,255,.35); }` e `.search-card label { color: #6e5822; }`

#### [laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_home_android.webp) — Nota 6,0
- **Banner de cookies cobre topo do card 1 e encosta no H2 (sem hierarquia nos botões):** `.cookie-banner { left: 12px; right: 12px; bottom: 10px; display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; }`
- **WhatsApp verde duplicado (header verde sólido + FAB cobrindo card 2 à direita):** `.whatsapp-fab { display: none; }`
- **H2 "Imóveis em destaque" quebra em 2 linhas por disputar espaço com "Ver todos →":** `@media (max-width: 640px) { .section-head { flex-direction: column; align-items: flex-start; gap: 6px; } }`
- **Select "Todos os bairros" apertado no chevron + contraste dos rótulos dourados:** `.search-card select { padding-right: 28px; }` e `.search-card label { color: #6e5822; }`

#### [laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_lista_desktop.webp) — Nota 7,5
- **Banner de cookies cobre o rodapé da sidebar de filtros e o canto do card 4:** `.cookie-banner { left: auto; right: 24px; bottom: 16px; display: flex; align-items: center; gap: 10px; }`
- **Select "Mais recentes" cria uma linha branca vazia abaixo do H1:** `.listing-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }`
- **WhatsApp duplicado (header + FAB verde no canto inferior direito):** `.whatsapp-fab { display: none; }`
- **Inputs `Mín.` e `Máx.` (Valor e Área) colados sem separação visual:** `.range-inputs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }`
- **Badges de 2 etiquetas empilham em 2 linhas nos cards 4 e 6 tampando a foto:** `.card-badges { display: flex; flex-wrap: nowrap; gap: 4px; font-size: 10px; white-space: nowrap; }`
- **Contraste fraco no breadcrumb e em `Cód. 1065`:** `.breadcrumb, .card-code { color: #5b6470; }`

#### [laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_lista_tablet.webp) — Nota 4,5
- **Barra fixa `Filtros | Ordenar | Mapa` flutua acima do rodapé deixando os cards vazarem por baixo junto dos cookies:** `.mobile-listing-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; }` e `.cookie-banner { bottom: 64px; z-index: 50; }`
- **Controle "Ordenar" duplicado (select gigante full-width no topo + botão na barra fixa):** `@media (max-width: 1024px) { .listing-sort-select { display: none; } }`
- **H1 centralizado enquanto breadcrumb está alinhado à esquerda:** `.listing-title { text-align: left; }`
- **WhatsApp duplicado (header + FAB verde espremido embaixo da barra fixa):** `.whatsapp-fab { display: none; }`
- **Cookies sem hierarquia entre "Aceito" e "Recusar":** `.cookie-btn-reject { background: transparent; color: #e2e8f0; border: 1px solid rgba(255,255,255,.35); }`

#### [laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_lista_iphone.webp) — Nota 4,0
- **Empilhamento triplo no rodapé: barra `Filtros | Ordenar | Mapa` flutuando acima dos cookies com card vazando embaixo:** `.mobile-listing-bar { bottom: 0; z-index: 40; }` e `.cookie-banner { bottom: 60px; left: 12px; right: 12px; z-index: 50; }`
- **FAB verde do WhatsApp colide/sobrepõe o botão de favoritar (coração) do card 2 + duplicação com o header verde:** `.whatsapp-fab { display: none; }`
- **Conteúdo do rodapé da lista sem folga para a barra fixa:** `.listing-grid { padding-bottom: 84px; }`
- **Cookies alto em 2 linhas com botões idênticos:** `.cookie-banner { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; }`
- **Contraste limítrofe em `Cód. 1065` e legendas `Área/Quartos/Vaga/Banheiros`:** `.card-code, .card-spec-label { color: #5b6470; }`

#### [laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_lista_android.webp) — Nota 4,5
- **Barra fixa `Filtros | Ordenar | Mapa` flutua acima dos cookies esmagando `R$ 550.000` e `1/5` do card 2 por baixo:** `.mobile-listing-bar { bottom: 0; z-index: 40; }` e `.cookie-banner { bottom: 60px; left: 12px; right: 12px; z-index: 50; }`
- **WhatsApp verde duplicado (header verde sólido + FAB flutuando sobre a foto do card 2):** `.whatsapp-fab { display: none; }`
- **Cookies sem hierarquia entre "Aceito" e "Recusar" e ocupando altura demais:** `.cookie-btn-reject { background: transparent; color: #e2e8f0; border: 1px solid rgba(255,255,255,.35); }`
- **Falta folga inferior para a barra fixa:** `.listing-grid { padding-bottom: 84px; }`

#### [laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_ficha_desktop.webp) — Nota 7,5
- **Banner de cookies cobre o parágrafo da descrição e a base dos cards de métricas (e botões sem hierarquia):** `.cookie-banner { left: auto; right: 24px; bottom: 16px; display: flex; align-items: center; gap: 10px; }`
- **Rótulos dourados das 5 caixinhas (`área útil`, `quartos`, `banheiros`, `vaga`, `suíte`) com contraste abaixo de 4,5:1:** `.spec-card-label { color: #5b6470; }`
- **Borda das caixinhas de métricas quase invisível sobre fundo branco:** `.spec-card { border: 1px solid #e2e8f0; }`
- **Subtítulo `Guilhermina, Praia Grande - SP` e telefone/cargo no card escuro com contraste fraco:** `.property-location { color: #475569; }` e `.broker-meta { color: #cbd5e1; }`
- **Rótulo `Valor` desalinhado e preço com `,00` (inconsistente com as demais telas) sem `R$/m²` visível:** `.price-row { display: flex; align-items: baseline; justify-content: space-between; }` *(e remover `,00` + exibir badge `R$ 5.733/m²` na sidebar)*

#### [laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_ficha_tablet.webp) — Nota 5,5
- **Faixa escura de preço full-bleed colada (`0px`) na foto hero arredondada e com recuo esquerdo desalinhado:** `.tablet-price-bar { margin: 16px 24px 0; border-radius: 14px; padding: 16px 20px; }`
- **Ausência total de CTA de conversão (WhatsApp / Agendar visita) na ficha em tablet:** `@media (max-width: 1024px) { .mobile-ficha-cta-bar { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; position: fixed; inset: auto 0 0 0; } }`
- **Buraco branco excessivo entre os pills (`R$ 5.733/m²`, `Cód. 1065`), o endereço e as abas:** `.property-location { margin: 12px 0 16px; }`
- **Banner de cookies corta o título "Sobre o imóvel" (e botões sem hierarquia):** `.cookie-banner { bottom: 76px; left: 24px; right: 24px; display: flex; align-items: center; justify-content: space-between; }`
- **Rótulos dourados das 5 caixinhas com baixo contraste:** `.spec-card-label { color: #5b6470; }`

#### [laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_ficha_iphone.webp) — Nota 4,5
- **Barra fixa `WHATSAPP | AGENDAR VISITA` flutua acima do banner de cookies, fatiando o texto da descrição por baixo:** `.mobile-ficha-cta-bar { bottom: 0; z-index: 40; padding: 10px 12px; background: #fff; }` e `.cookie-banner { bottom: 72px; left: 12px; right: 12px; z-index: 50; }`
- **WhatsApp verde duplicado (pílula verde sólida no header + botão verde `WHATSAPP` na barra fixa):** `@media (max-width: 640px) { .ficha-page .header-cta { display: none; } }`
- **5º atributo (`1 suíte`) some na grade de 4 colunas e abas truncam à direita sem indicação de scroll:** `.specs-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }` e `.tabs-bar { mask-image: linear-gradient(90deg, #000 88%, transparent); }`
- **Badges `Aceita financiamento` e `Aceita permuta` desalinhados ao lado do preço no card escuro:** `.price-card { flex-direction: column; align-items: flex-start; gap: 10px; }`
- **Contraste fraco nos rótulos dourados das caixinhas:** `.spec-card-label { color: #5b6470; }`

#### [laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/laupp_ficha_android.webp) — Nota 4,5
- **Barra fixa `WHATSAPP | AGENDAR VISITA` flutua acima dos cookies fatiando "Sobre o imóvel" por cima e por baixo:** `.mobile-ficha-cta-bar { bottom: 0; z-index: 40; padding: 10px 12px; background: #fff; }` e `.cookie-banner { bottom: 72px; left: 12px; right: 12px; z-index: 50; }`
- **WhatsApp verde duplicado (header verde sólido + botão verde na barra fixa):** `@media (max-width: 640px) { .ficha-page .header-cta { display: none; } }`
- **5º atributo (`1 suíte`) omitido e abas cortadas à direita sem fade de rolagem:** `.specs-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }` e `.tabs-bar { mask-image: linear-gradient(90deg, #000 88%, transparent); }`
- **Badges no card escuro de preço com larguras desiguais ao lado do valor:** `.price-card { flex-direction: column; align-items: flex-start; gap: 10px; }`
- **Contraste fraco nos rótulos dourados das caixinhas:** `.spec-card-label { color: #5b6470; }`

---

#### Referência — Casa Paris

#### [paris_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/paris_home_desktop.webp) — Nota 8,5
- **Banner de cookies cobre parte da foto do card 1:** `.cookie-pill { bottom: 12px; left: 50%; transform: translateX(-50%); }`
- **Eyebrow "EM DESTAQUE" com contraste muito baixo sobre fundo branco:** `.section-eyebrow { color: #6b655c; }`
- **FAB do WhatsApp muito próximo da seta redonda `>` do carrossel:** `.whatsapp-fab { bottom: 20px; right: 20px; width: 48px; height: 48px; }`

#### [paris_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/paris_home_tablet.webp) — Nota 8,0
- **Banner de cookies cobre as métricas/rodapé do card 1:** `.featured-section { padding-bottom: 72px; }` e `.cookie-pill { bottom: 8px; }`
- **Texto "Já tem o código do imóvel?" quebra em 2 linhas na barra `# CÓDIGO`:** `.code-bar-label { white-space: nowrap; font-size: 14px; }`
- **Eyebrow "EM DESTAQUE" com contraste fraco:** `.section-eyebrow { color: #6b655c; }`

#### [paris_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/paris_home_iphone.webp) — Nota 7,0
- **FAB do WhatsApp cobre diretamente o link "Ver todos →":** `@media (max-width: 640px) { .whatsapp-fab { width: 46px; height: 46px; bottom: 72px; right: 12px; } }`
- **Banner de cookies tampa o subtítulo "Primeira linha" e fica colado no WhatsApp:** `@media (max-width: 640px) { .cookie-pill { left: 12px; right: 12px; bottom: 10px; max-width: none; } }`
- **Headline deixa "Grande" órfã na 3ª linha e "EM DESTAQUE" tem baixo contraste:** `.hero-title { text-wrap: balance; font-size: 26px; }` e `.section-eyebrow { color: #6b655c; }`

#### [paris_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/rev4/paris_home_android.webp) — Nota 7,5
- **Banner de cookies cobre o topo do card 1 e FAB do WhatsApp cobre o badge do card 2 na borda direita:** `@media (max-width: 640px) { .cookie-pill { left: 12px; right: 12px; bottom: 10px; } .whatsapp-fab { bottom: 68px; right: 12px; width: 46px; height: 46px; } }`
- **Headline deixa "Grande" órfã na 3ª linha:** `.hero-title { text-wrap: balance; font-size: 27px; }`
- **Eyebrow "EM DESTAQUE" com contraste fraco:** `.section-eyebrow { color: #6b655c; }`

---

### (3) Veredito (3 linhas)

No desktop, a base visual do novo site Laupp (média **7,5**) é competitiva e limpa, precisando apenas de polimento de contraste, remoção da duplicidade de WhatsApp e um banner de cookies mais compacto e hierárquico.
No tablet e no mobile, porém, o site hoje **reprova** em lista e ficha (notas **4,0–5,5**): barras fixas flutuando acima do banner de cookies fatiam o conteúdo por baixo, o FAB do WhatsApp colide com botões do card e a ficha tablet perdeu seus CTAs de conversão.
Corrigindo a ancoragem das barras fixas em `bottom: 0`, eliminando o FAB redundante de WhatsApp, ajustando a ficha tablet e escurecendo os rótulos dourados, a Laupp supera a Casa Paris em todos os aparelhos.


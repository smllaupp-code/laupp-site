# AGY_RESPOSTA
- status: OK
- modelo: gemini-4-neon | modo: plan | tempo: 275s
- pasta: F:\ClaudeTmp\direcao_visual\cp\eval_v5

---
Avaliação concluída nas 24 capturas de [eval_v5](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5) usando a mesma régua congelada v1 para Laupp e Casa Paris (descontando volume e qualidade das fotos). Nenhum arquivo foi editado.

### (1) Tabela comparativa (régua 2 a 10)

| Página | Aparelho | Laupp | Paris |
| :--- | :--- | :---: | :---: |
| Home | Desktop | 8 | 8 |
| Home | Tablet | 6 | 7 |
| Home | iPhone | 7 | 5 |
| Home | Android | 8 | 7 |
| Lista | Desktop | 7 | 7 |
| Lista | Tablet | 6 | 7 |
| Lista | iPhone | 7 | 4 |
| Lista | Android | 7 | 6 |
| Ficha | Desktop | 7 | 5 |
| Ficha | Tablet | 6 | 7 |
| Ficha | iPhone | 6 | 5 |
| Ficha | Android | 7 | 6 |

---

### (2) O que falta para 10 no Laupp (por tela)

- **Home | Desktop** ([laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_home_desktop.webp) — nota 8):
  - Botão flutuante do WhatsApp invade a borda direita do 3º card e cola no topo da barra de cookies; barra de cookies ocupa 100% da largura cortando os 3 cards e deixando grande vazio no meio; botão "Fale comigo" no topo tem destaque discreto.
  - **CSS (1 linha):** `.cookie-bar{max-width:540px;left:16px;right:auto;bottom:16px;border-radius:999px} .wa-fab{right:20px;bottom:20px} .header-cta{background:#127347;border-color:#127347}`

- **Home | Tablet** ([laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_home_tablet.webp) — nota 6):
  - Título "Imóveis em Praia Grande" grande demais, quase encostando nas bordas laterais; botão do WhatsApp sobrepõe o 2º card e cola nos cookies; texto dos cookies quebra com "Privacidade." órfã na 2ª linha.
  - **CSS (1 linha):** `@media(max-width:1024px){.hero-title{font-size:clamp(2.25rem,5vw,3rem);max-width:18ch;margin-inline:auto} .wa-fab{display:none} .cookie-bar{max-width:540px;left:16px;right:auto;bottom:16px;border-radius:999px;white-space:nowrap}}`

- **Home | iPhone** ([laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_home_iphone.webp) — nota 7):
  - "Imóveis em destaque" quebra em 2 linhas e a palavra "destaque" fica cortada atrás da barra de cookies; texto "Todos os bairros" muito colado na seta do campo.
  - **CSS (1 linha):** `@media(max-width:640px){.section-header{flex-wrap:wrap;gap:6px} .section-title{flex:1 0 100%;font-size:1.5rem} .hero-select{padding-right:2.25rem;text-overflow:ellipsis}}`

- **Home | Android** ([laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_home_android.webp) — nota 8):
  - "Imóveis em destaque" quebra sem necessidade em 2 linhas deixando vazio abaixo de "Ver todos →" e empurrando os cards para a barra de cookies; respiro justo antes da seta em "Todos os bairros".
  - **CSS (1 linha):** `@media(max-width:640px){.section-header{flex-wrap:wrap;align-items:baseline} .section-title{flex:1 0 100%;white-space:nowrap} .hero-select{padding-right:2.25rem}}`

- **Lista | Desktop** ([laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_lista_desktop.webp) — nota 7):
  - Seletor "Mais recentes" fica desalinhado para fora da borda direita dos 3 cards e alto demais (na linha do breadcrumb); barra de cookies em largura total corta a 2ª linha e a lateral; "Fale comigo" no topo branco tem contraste tímido.
  - **CSS (1 linha):** `.list-toolbar{display:flex;justify-content:space-between;align-items:center;width:100%} .cookie-bar{max-width:540px;left:16px;right:auto;bottom:16px;border-radius:999px} .header-cta{background:#127347;color:#fff;border-color:#127347}`

- **Lista | Tablet** ([laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_lista_tablet.webp) — nota 6):
  - Duas barras fixas escuras empilhadas no rodapé (`Filtros | Ordenar | Mapa` + cookies = ~104 px) cortando a base dos cards 3 e 4; título H1 centralizado enquanto o breadcrumb acima está à esquerda.
  - **CSS (1 linha):** `@media(max-width:1024px){.list-title{text-align:left} .mobile-filter-bar{position:static;margin:0 0 16px;border-radius:12px} .cookie-bar{max-width:540px;left:16px;right:auto;bottom:16px;border-radius:999px}}`

- **Lista | iPhone** ([laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_lista_iphone.webp) — nota 7):
  - Duas barras fixas escuras empilhadas no rodapé (~105 px, 12,5% da tela) cortando o 2º card e colando na seta do carrossel.
  - **CSS (1 linha):** `@media(max-width:640px){.mobile-filter-bar{position:static;margin:0 0 12px;border-radius:12px} .cookie-bar{padding:8px 12px;font-size:12px}}`

- **Lista | Android** ([laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_lista_android.webp) — nota 7):
  - Duas barras fixas escuras empilhadas no rodapé (~105 px) formando bloco pesado colado abaixo do preço do 2º card.
  - **CSS (1 linha):** `@media(max-width:640px){.mobile-filter-bar{position:static;margin:0 0 12px;border-radius:12px} .cookie-bar{padding:8px 12px;font-size:12px}}`

- **Ficha | Desktop** ([laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_ficha_desktop.webp) — nota 7):
  - Barra fixa de cookies em largura total corta pela metade o botão "AGENDAR VISITA" no card lateral; foto principal alta demais empurra o card de conversão para baixo; "Fale comigo" discreto no topo.
  - **CSS (1 linha):** `.ficha-hero img{max-height:360px;object-fit:cover} .cookie-bar{max-width:540px;left:16px;right:auto;bottom:16px;border-radius:999px} .header-cta{background:#127347;color:#fff;border-color:#127347}`

- **Ficha | Tablet** ([laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_ficha_tablet.webp) — nota 6):
  - Vão vertical exagerado (~100 px somados) entre as pílulas de valor/código, o endereço e as abas; duas barras fixas empilhadas no rodapé (`WHATSAPP | AGENDAR VISITA` + cookies = ~112 px).
  - **CSS (1 linha):** `@media(max-width:1024px){.ficha-address{margin:12px 0 16px} .ficha-tabs{margin-top:0} body.has-cookie-banner .sticky-cta-bar{display:none}}`

- **Ficha | iPhone** ([laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_ficha_iphone.webp) — nota 6):
  - Duas barras fixas empilhadas no rodapé (~116 px, quase 14% da tela) cortando a 2ª linha de atributos (`1 vaga`, `1 suíte`); dois botões verdes competindo na mesma dobra (`Fale comigo` e `WHATSAPP`); aba "Financiamento" cortada no fade direito.
  - **CSS (1 linha):** `@media(max-width:640px){.ficha-hero img{max-height:220px;object-fit:cover} body.has-cookie-banner .sticky-cta-bar{display:none} .ficha-tabs{gap:16px;font-size:14px}}`

- **Ficha | Android** ([laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v5/laupp_ficha_android.webp) — nota 7):
  - Duas barras fixas empilhadas no rodapé (~116 px) e leve redundância visual entre dois botões verdes simultâneos (`Fale comigo` no topo e `WHATSAPP` na base).
  - **CSS (1 linha):** `@media(max-width:640px){body.has-cookie-banner .sticky-cta-bar{display:none} .ficha-page .header-cta{background:transparent;color:#0e2431;border:1px solid #cbd5e1}}`

---

### (3) Veredito

O Laupp já supera o Casa Paris no conjunto (média 6,8 contra 6,2), com clareza bem maior no chamado para conversa, cards mais legíveis e zero quebras graves no celular (onde o Paris corta texto e banner no iPhone).
O que impede o Laupp de chegar perto de 9–10 são quatro ajustes concentrados: tirar o empilhamento de barra fixa + barra cheia de cookies, corrigir o H1 gigante e os vãos no tablet, alinhar o seletor "Mais recentes" no desktop e destravar o título "Imóveis em destaque" no iPhone.
Feitos esses ajustes de CSS, o Laupp passa a liderar com folga em todos os 4 aparelhos e atinge nível de referência de mercado.


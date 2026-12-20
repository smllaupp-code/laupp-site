# AGY_RESPOSTA
- status: OK
- modelo: gemini-4-neon | modo: plan | tempo: 234s
- pasta: F:\ClaudeTmp\direcao_visual\cp\eval_v6

---
### 1. Tabela de Avaliação (Régua Congelada v1)

| Página | Aparelho | Laupp | Paris |
| :--- | :--- | :---: | :---: |
| Home | Desktop | 8 | 9 |
| Home | Tablet | 8 | 9 |
| Home | iPhone | 9 | 6 |
| Home | Android | 9 | 7 |
| Lista | Desktop | 7 | 8 |
| Lista | Tablet | 5 | 9 |
| Lista | iPhone | 8 | 4 |
| Lista | Android | 8 | 7 |
| Ficha | Desktop | 9 | 7 |
| Ficha | Tablet | 5 | 8 |
| Ficha | iPhone | 8 | 6 |
| Ficha | Android | 9 | 8 |

---

### 2. O que falta no Laupp para nota 10

- **Home — Desktop** ([laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_home_desktop.webp)): botão flutuante do WhatsApp deslocado alto na lateral direita (além de duplicar o "Fale comigo" do topo), banner de cookies largo cobrindo parte do 1º card e rótulos dourados da busca com contraste leve.
  - CSS: `.whatsapp-fab { bottom: 24px; right: 24px; } .cookie-banner { max-width: 420px; padding: 8px 14px; } .search-field label { color: #5c4b1f; }`
- **Home — Tablet** ([laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_home_tablet.webp)): botão flutuante do WhatsApp alto invadindo a borda do 2º card, banner de cookies largo cobrindo o nome do bairro nos dois cards e rótulos dourados com contraste leve.
  - CSS: `@media (max-width: 1024px) { .whatsapp-fab { display: none; } .cookie-banner { max-width: 400px; font-size: 12px; } .search-field label { color: #5c4b1f; } }`
- **Home — iPhone** ([laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_home_iphone.webp)): link "Ver todos →" desalinhado do título "Imóveis em destaque", texto "Todos os bairros" muito colado à seta do select e contraste leve nos rótulos dourados.
  - CSS: `@media (max-width: 480px) { .section-head { align-items: flex-end; } .search-select { padding-right: 28px; font-size: 14px; } .search-field label { color: #5c4b1f; } }`
- **Home — Android** ([laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_home_android.webp)): link "Ver todos →" alinhado ao subtítulo em vez do título "Imóveis em destaque", folga justa no select "Todos os bairros" e contraste leve nos rótulos da busca.
  - CSS: `@media (max-width: 480px) { .section-head { align-items: flex-end; } .search-select { padding-right: 28px; } .search-field label { color: #5c4b1f; } }`
- **Lista — Desktop** ([laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_lista_desktop.webp)): banner de cookies tampando o preço do 4º card e a base dos filtros, título `TIPO DE IMÓVEL` em dourado (inconsistente com os demais títulos escuros), campos `Mín./Máx.` colados sem espaço e botão do WhatsApp alto à direita.
  - CSS: `.filter-label { color: #0e2633; } .range-inputs { gap: 8px; } .whatsapp-fab { bottom: 24px; right: 24px; } .cookie-banner { max-width: 400px; }`
- **Lista — Tablet** ([laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_lista_tablet.webp)): barra fixa `Filtros | Ordenar | Mapa` flutuando solta acima da borda inferior com texto dos cards vazando por baixo dela e colidindo com a pílula de cookies.
  - CSS: `@media (min-width: 641px) and (max-width: 1024px) { .mobile-filter-bar { bottom: 0; z-index: 40; } .cookie-banner { bottom: 64px; left: 16px; } }`
- **Lista — iPhone** ([laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_lista_iphone.webp)): barra `Filtros | Ordenar | Mapa` e barra de cookies com o mesmo fundo escuro se fundindo num bloco alto (~105px) que corta o preço do 2º card na dobra inicial.
  - CSS: `@media (max-width: 480px) { .mobile-filter-bar { height: 44px; border-bottom: 1px solid rgba(255,255,255,.22); } .cookie-banner { background: #163242; padding: 8px 12px; } }`
- **Lista — Android** ([laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_lista_android.webp)): mesma fusão visual das duas barras fixas escuras no rodapé (~105px), sem separação clara entre os controles da lista e o aviso de cookies.
  - CSS: `@media (max-width: 480px) { .mobile-filter-bar { height: 44px; border-bottom: 1px solid rgba(255,255,255,.22); } .cookie-banner { background: #163242; padding: 8px 12px; } }`
- **Ficha — Desktop** ([laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_ficha_desktop.webp)): banner de cookies largo cobrindo o título "Sobre o imóvel" e o início da descrição, contraste suave nos rótulos dourados dos 5 quadros de atributos e avatar cinza genérico no corretor.
  - CSS: `.cookie-banner { max-width: 400px; padding: 8px 14px; } .spec-card__label { color: #5c4b1f; } .broker-avatar { background: #163242; color: #e8cfa0; }`
- **Ficha — Tablet** ([laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_ficha_tablet.webp)): barra fixa `WHATSAPP | AGENDAR VISITA` flutuando no meio do parágrafo "Sobre o imóvel", deixando linhas do texto vazarem por baixo dela e sob a pílula de cookies.
  - CSS: `@media (min-width: 641px) and (max-width: 1024px) { .sticky-cta-bar { bottom: 0; background: #fff; box-shadow: 0 -4px 16px rgba(0,0,0,.08); } .cookie-banner { bottom: 72px; } }`
- **Ficha — iPhone** ([laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_ficha_iphone.webp)): aba `Financiamento` cortada na lateral direita sem indicação clara de rolagem, contraste suave nos rótulos dourados dos atributos e altura somada (~112px) das barras fixas cortando a 2ª linha de atributos.
  - CSS: `@media (max-width: 480px) { .tabs-nav { padding-right: 32px; gap: 16px; } .spec-card__label { color: #5c4b1f; } .sticky-cta-bar { padding: 8px 12px; } }`
- **Ficha — Android** ([laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v6/laupp_ficha_android.webp)): aba `Financiamento` cortada/esmaecida na borda direita sem pista clara de rolagem lateral e contraste suave nos rótulos dourados dos quadros de atributos.
  - CSS: `@media (max-width: 480px) { .tabs-nav { padding-right: 32px; gap: 16px; } .spec-card__label { color: #5c4b1f; } }`

---

### 3. Veredito

O Laupp já supera a Casa Paris no celular (onde a referência sofre cortes de texto e colisões de cookies/WhatsApp) e na Ficha Desktop, graças ao chamado para conversa muito mais direto (`Fale comigo`, `CONVERSAR NO WHATSAPP` e `AGENDAR VISITA`).
O único gargalo grave do Laupp hoje é o breakpoint de Tablet na Lista e na Ficha, onde a barra fixa inferior flutua acima do rodapé com conteúdo vazando por baixo e colidindo com o banner de cookies.
Corrigindo a ancoragem das barras fixas no Tablet, alinhando o botão flutuante do WhatsApp no Desktop e ajustando o contraste dos rótulos dourados e a largura do banner de cookies, o Laupp atinge padrão consistente de referência em todas as telas.


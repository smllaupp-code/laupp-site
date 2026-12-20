# AGY_RESPOSTA
- status: OK
- modelo: gemini-4-neon | modo: plan | tempo: 270s
- pasta: F:\ClaudeTmp\direcao_visual\cp\eval_v7

---
### 1. Notas comparativas (Régua congelada v1)

| Página | Aparelho | Laupp | Paris |
|---|---|---:|---:|
| Home | Desktop (1440) | 8 | 8 |
| Home | Tablet (820x1180) | 7 | 8 |
| Home | iPhone (390x844) | 8 | 6 |
| Home | Android (412x915) | 9 | 7 |
| Lista | Desktop (1440) | 7 | 8 |
| Lista | Tablet (820x1180) | 6 | 8 |
| Lista | iPhone (390x844) | 7 | 4 |
| Lista | Android (412x915) | 7 | 6 |
| Ficha | Desktop (1440) | 7 | 6 |
| Ficha | Tablet (820x1180) | 7 | 7 |
| Ficha | iPhone (390x844) | 7 | 5 |
| Ficha | Android (412x915) | 8 | 7 |

---

### 2. O que falta para 10 no Laupp (por tela)

- **Home | Desktop (1440)** ([laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_home_desktop.webp) — nota **8**): banner de cookies alto em 4 linhas invade o 1º card; botão flutuante de WhatsApp é redundante com `Fale comigo` no topo e cola na seta do carrossel.
  - CSS: `.cookie-banner { max-width: none; white-space: nowrap; padding: 8px 16px; border-radius: 999px; } .whatsapp-fab { display: none; }`
- **Home | Tablet (820x1180)** ([laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_home_tablet.webp) — nota **7**): banner de cookies alto em 4 linhas tampa o bairro e a base do 1º card; botão flutuante de WhatsApp duplica o `Fale comigo` do topo.
  - CSS: `.cookie-banner { max-width: calc(100% - 32px); white-space: nowrap; padding: 8px 16px; } .whatsapp-fab { display: none; }`
- **Home | iPhone (390x844)** ([laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_home_iphone.webp) — nota **8**): sobra espaço escuro vazio abaixo do card `# CÓDIGO` (empurrando os cards para fora da dobra e deixando o título colado nos cookies); `Todos os bairros` encosta na seta do campo.
  - CSS: `.hero { padding-bottom: 24px; } .hero-select { padding-right: 32px; text-overflow: ellipsis; }`
- **Home | Android (412x915)** ([laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_home_android.webp) — nota **9**): sobra espaço escuro vazio abaixo do card `# CÓDIGO`, reduzindo o espaço visível dos imóveis em destaque na primeira dobra.
  - CSS: `.hero { padding-bottom: 24px; }`
- **Lista | Desktop (1440)** ([laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_lista_desktop.webp) — nota **7**): banner de cookies volumoso em 4 linhas vaza da coluna de filtros e cobre o `R$` do preço (`R$ 285.000`) do 1º card da 2ª linha; botão flutuante de WhatsApp repete o CTA do topo.
  - CSS: `.cookie-banner { inset: auto 0 0 0; max-width: none; border-radius: 0; padding: 10px 24px; } .whatsapp-fab { display: none; }`
- **Lista | Tablet (820x1180)** ([laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_lista_tablet.webp) — nota **6**): banner de cookies em 4 linhas empilhado sobre a barra `Filtros | Ordenar | Mapa` tampa todos os ícones do 3º card; ausência do selo `~80 m da praia` no 3º card desalinha `Cód.` e `R$/m²` na 2ª linha.
  - CSS: `.cookie-banner { inset: auto 0 0 0; z-index: 60; min-height: 54px; border-radius: 0; } .card-meta-footer { margin-top: auto; }`
- **Lista | iPhone (390x844)** ([laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_lista_iphone.webp) — nota **7**): duas barras fixas escuras empilhadas no rodapé (~104 px) cortam ao meio o preço `R$ 550.000` do 2º card.
  - CSS: `.cookie-banner { position: fixed; inset: auto 0 0 0; z-index: 60; min-height: 54px; }`
- **Lista | Android (412x915)** ([laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_lista_android.webp) — nota **7**): duas barras fixas escuras empilhadas no rodapé (~104 px) roubam altura útil e cortam o título do 2º card.
  - CSS: `.cookie-banner { position: fixed; inset: auto 0 0 0; z-index: 60; min-height: 54px; }`
- **Ficha | Desktop (1440)** ([laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_ficha_desktop.webp) — nota **7**): banner de cookies em 4 linhas cobre metade dos cards `75 m² área útil` e `2 quartos` e o início da descrição.
  - CSS: `.cookie-banner { inset: auto 0 0 0; max-width: none; border-radius: 0; padding: 10px 24px; }`
- **Ficha | Tablet (820x1180)** ([laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_ficha_tablet.webp) — nota **7**): banner de cookies alto em 4 linhas empilhado sobre a barra `WHATSAPP | AGENDAR VISITA` (~152 px somados) tampa metade do texto `Sobre o imóvel`.
  - CSS: `.cookie-banner { inset: auto 0 0 0; z-index: 60; min-height: 60px; border-radius: 0; padding: 10px 20px; }`
- **Ficha | iPhone (390x844)** ([laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_ficha_iphone.webp) — nota **7**): duas barras fixas empilhadas no rodapé (~112 px) cortam a 2ª linha de especificações (`1 vaga`, `1 suíte`); grade de 3 colunas para 5 cards deixa 1 espaço vazio.
  - CSS: `.cookie-banner { inset: auto 0 0 0; z-index: 60; min-height: 58px; } .specs-grid { display: flex; flex-wrap: wrap; justify-content: center; }`
- **Ficha | Android (412x915)** ([laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v7/laupp_ficha_android.webp) — nota **8**): duas barras fixas empilhadas no rodapé (~112 px) pesam na primeira visita; grade de 3 colunas para 5 cards deixa 1 célula vazia na 2ª linha.
  - CSS: `.cookie-banner { inset: auto 0 0 0; z-index: 60; min-height: 58px; } .specs-grid { display: flex; flex-wrap: wrap; justify-content: center; }`

---

### 3. Veredito

O Laupp já supera a Casa Paris na média geral (7,3 contra 6,7) por ter melhor hierarquia na ficha, chamado para conversa muito mais claro (`Fale comigo`, `CONVERSAR NO WHATSAPP`, `AGENDAR VISITA`) e zero cortes de texto ou botões no celular.
O que impede o Laupp de chegar a 9–10 hoje é quase todo concentrado em um único componente: o banner de cookies (cápsula alta em 4 linhas tampando preços, cards e texto no desktop/tablet, e empilhado sobre barras fixas no celular e tablet).
Transformando os cookies em faixa compacta de 1 linha que cobre temporariamente a barra inferior na primeira visita, removendo o WhatsApp flutuante redundante no desktop/tablet e enxugando a base do hero móvel, o Laupp atinge nível de referência em todas as 12 telas.


# AGY_RESPOSTA
- status: OK
- modelo: gemini-4-neon | modo: plan | tempo: 273s
- pasta: F:\ClaudeTmp\direcao_visual\cp\eval_v9

---
### (1) Tabela comparativa (Régua congelada v1)

| Página | Aparelho | Laupp | Paris |
| :--- | :--- | :---: | :---: |
| Home | Desktop (1440) | 8 | 8 |
| Home | Tablet (820x1180) | 7 | 8 |
| Home | iPhone (390x844) | 8 | 6 |
| Home | Android (412x915) | 9 | 7 |
| Lista | Desktop (1440) | 8 | 8 |
| Lista | Tablet (820x1180) | 6 | 8 |
| Lista | iPhone (390x844) | 7 | 4 |
| Lista | Android (412x915) | 7 | 7 |
| Ficha | Desktop (1440) | 8 | 6 |
| Ficha | Tablet (820x1180) | 6 | 8 |
| Ficha | iPhone (390x844) | 7 | 5 |
| Ficha | Android (412x915) | 8 | 7 |

---

### (2) O que falta para 10 no Laupp (por tela)

- **Home — Desktop (1440)** ([laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_desktop.webp)) — nota 8:
  - Banner de cookies largo demais (~53% da tela), cobrindo 2 cards de imóveis; contraste dos rótulos do filtro (`Tipo de imóvel`, `Bairro`) um pouco suave e sombra residual à direita da caixa de busca.
  - CSS: `.cookie-banner { max-width: 440px; padding: 8px 14px; font-size: 12px; } .hero-search label { color: #3d4852; }`

- **Home — Tablet (820x1180)** ([laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_tablet.webp)) — nota 7:
  - Banner de cookies ocupa ~92% da largura flutuando acima da borda inferior, cortando o nome dos bairros nos 2 cards com código e R$/m² vazando por baixo; caixa de busca um pouco mais estreita que a grade de cards.
  - CSS: `@media (max-width: 1024px) { .cookie-banner { left: 16px; right: auto; bottom: 12px; max-width: 420px; } .hero-search-wrap { max-width: 100%; } }`

- **Home — iPhone (390x844)** ([laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_iphone.webp)) — nota 8:
  - Excesso de espaço vazio escuro abaixo do bloco `# CÓDIGO`, empurrando o 1º card para fora da dobra; texto `Todos os bairros` muito colado na seta do campo e link `Ver todos →` desalinhado da base do título.
  - CSS: `@media (max-width: 430px) { .hero { padding-bottom: 24px; } .hero-search select { padding-right: 28px; } .section-head { align-items: flex-end; } }`

- **Home — Android (412x915)** ([laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_android.webp)) — nota 9:
  - Espaço inferior do hero ainda um pouco alto (cortando boa parte da prévia do 1º card) e `Ver todos →` levemente acima da linha de base de `Imóveis em destaque`.
  - CSS: `@media (max-width: 430px) { .hero { padding-bottom: 24px; } .section-head { align-items: flex-end; } }`

- **Lista — Desktop (1440)** ([laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_desktop.webp)) — nota 8:
  - Banner de cookies largo demais atravessa a barra lateral, cobre o 4º card inteiro e corta o preço (`R$ 485.000`) do 5º card; contraste dos chips de `TIPO DE IMÓVEL` e `QUARTOS` mais fraco que os botões de `DISTÂNCIA DA PRAIA`.
  - CSS: `.cookie-banner { max-width: 340px; } .filter-chip, .filter-circle { color: #1a2b3c; border-color: #94a3b8; }`

- **Lista — Tablet (820x1180)** ([laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_tablet.webp)) — nota 6:
  - Barra fixa `Filtros | Ordenar | Mapa` flutua no ar acima de um banner de cookies largo (~120 px somados), deixando pedaços dos cards presos entre e abaixo das duas barras; selo opcional `~80 m da praia` desalinha o `Cód.` entre cards vizinhos.
  - CSS: `@media (max-width: 1024px) { .list-sticky-bar { bottom: 0; z-index: 50; } .cookie-banner { position: fixed; inset: auto 0 0 0; z-index: 60; border-radius: 0; } .card-meta { margin-top: auto; } }`

- **Lista — iPhone (390x844)** ([laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_iphone.webp)) — nota 7:
  - Duas barras fixas escuras empilhadas na base (`Filtros | Ordenar | Mapa` + cookies = ~90 px), pesando o rodapé na primeira visita e cortando o preço `R$ 550.000` do 2º card.
  - CSS: `@media (max-width: 767px) { .list-sticky-bar { bottom: 0; z-index: 50; } .cookie-banner { position: fixed; inset: auto 0 0 0; z-index: 60; } }`

- **Lista — Android (412x915)** ([laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_android.webp)) — nota 7:
  - Mesmo empilhamento das duas barras fixas escuras na base (~90 px), tomando área útil demais e cortando o título do 2º card na primeira visita.
  - CSS: `@media (max-width: 767px) { .list-sticky-bar { bottom: 0; z-index: 50; } .cookie-banner { position: fixed; inset: auto 0 0 0; z-index: 60; } }`

- **Ficha — Desktop (1440)** ([laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_desktop.webp)) — nota 8:
  - Banner de cookies largo demais (~53% da tela) tapa completamente o subtítulo `Sobre o imóvel` e corta o início da descrição na coluna esquerda.
  - CSS: `.cookie-banner { max-width: 420px; left: 20px; bottom: 16px; padding: 8px 14px; font-size: 12px; }`

- **Ficha — Tablet (820x1180)** ([laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_tablet.webp)) — nota 6:
  - Barra fixa `WHATSAPP | AGENDAR VISITA` flutua destacada acima do banner de cookies largo (~125 px somados), com linhas de `Sobre o imóvel` vazando no vão entre e sob as barras; rótulo `WHATSAPP` menos claro que `CONVERSAR NO WHATSAPP`.
  - CSS: `@media (max-width: 1024px) { .ficha-cta-bar { bottom: 0; z-index: 50; } .cookie-banner { position: fixed; inset: auto 0 0 0; z-index: 60; border-radius: 0; } }`

- **Ficha — iPhone (390x844)** ([laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_iphone.webp)) — nota 7:
  - Barra fixa de CTA empilhada sobre a barra de cookies (~100 px na base, além do topo fixo com `Fale comigo`), cortando pela metade os cards `1 vaga` e `1 suíte`.
  - CSS: `@media (max-width: 767px) { .ficha-cta-bar { bottom: 0; z-index: 50; } .cookie-banner { position: fixed; inset: auto 0 0 0; z-index: 60; } }`

- **Ficha — Android (412x915)** ([laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_android.webp)) — nota 8:
  - Mesmo empilhamento de duas barras fixas no rodapé (~100 px), gerando peso visual excessivo na base (e repetindo o botão de WhatsApp já visível no cabeçalho fixo).
  - CSS: `@media (max-width: 767px) { .ficha-cta-bar { bottom: 0; z-index: 50; } .cookie-banner { position: fixed; inset: auto 0 0 0; z-index: 60; } }`

---

### (3) Veredito

O Laupp já supera a Casa Paris na média geral, destacando-se pelo chamado para conversa muito mais claro (`Fale comigo` no topo e card do corretor acima da dobra na Ficha Desktop) e pela estabilidade no celular (onde a Paris corta textos, botões de galeria e até o próprio banner de cookies).
O único gargalo estrutural que impede o Laupp de chegar a notas 9–10 é a convivência do banner de cookies com o layout: largo demais no desktop/tablet e empilhado com barras fixas na Lista e na Ficha (especialmente crítico no tablet, onde a barra fixa flutua com conteúdo vazando por baixo).
Reduzindo a largura do aviso de cookies no desktop e fazendo-o sobrepor temporariamente a barra inferior (em vez de empilhar) no tablet e no celular, o Laupp atinge nível de referência de mercado em todas as telas.


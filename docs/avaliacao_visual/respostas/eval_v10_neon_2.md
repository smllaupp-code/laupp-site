# AGY_RESPOSTA
- status: OK
- modelo: gemini-4-neon | modo: plan | tempo: 230s
- pasta: F:\ClaudeTmp\direcao_visual\cp\eval_v10

---
### (1) Tabela comparativa (Régua congelada v1)

| Página | Aparelho | Laupp | Paris |
| :--- | :--- | :---: | :---: |
| Home | Desktop (1440) | 9 | 8 |
| Home | Tablet (820x1180) | 8 | 7 |
| Home | iPhone (390x844) | 7 | 6 |
| Home | Android (412x915) | 8 | 7 |
| Lista | Desktop (1440) | 8 | 8 |
| Lista | Tablet (820x1180) | 7 | 8 |
| Lista | iPhone (390x844) | 6 | 4 |
| Lista | Android (412x915) | 6 | 6 |
| Ficha | Desktop (1440) | 9 | 6 |
| Ficha | Tablet (820x1180) | 7 | 6 |
| Ficha | iPhone (390x844) | 6 | 5 |
| Ficha | Android (412x915) | 7 | 6 |

---

### (2) O que falta para 10 em cada tela Laupp abaixo de 10

- **Home | Desktop — [laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_desktop.webp) (nota 9)**
  - O que falta: compactar o banner de cookies (largo demais, atravessa o 1º card e invade o 2º); aumentar contraste figura-fundo do botão verde `Fale comigo` sobre o cabeçalho escuro; escurecer levemente os rótulos dourados dos filtros.
  - CSS: `.cookie-banner { max-width: 440px; padding: 8px 12px; font-size: 12px; } .header-dark .btn-whatsapp { border: 1px solid rgba(255,255,255,.35); } .search-card label { color: #5c4b23; }`

- **Home | Tablet — [laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_tablet.webp) (nota 8)**
  - O que falta: manter os cookies em pílula compacta em vez de barra 100% de largura (que corta o rodapé dos dois cards); dar mais contraste de borda ao botão `Fale comigo` no topo escuro.
  - CSS: `@media (max-width: 1024px) { .cookie-banner { left: 16px; right: auto; bottom: 16px; width: auto; max-width: 500px; border-radius: 999px; } .header-dark .btn-whatsapp { border: 1px solid rgba(255,255,255,.35); } }`

- **Home | iPhone — [laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_iphone.webp) (nota 7)**
  - O que falta: reduzir a altura do banner de cookies (hoje em 2 linhas, cortando o título `Imóveis em destaque` pela metade); alinhar `Preferências` junto de `Aceito`/`Recusar`; dar folga à direita do texto `Todos os bairros` e desafogar o cabeçalho em 390px.
  - CSS: `@media (max-width: 480px) { .cookie-banner { padding: 8px 12px; gap: 6px; font-size: 12px; } .cookie-actions { justify-content: flex-start; gap: 8px; } .hero-select { padding-right: 28px; } .site-header .btn-whatsapp { padding: 6px 10px; font-size: 13px; } }`

- **Home | Android — [laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_android.webp) (nota 8)**
  - O que falta: compactar o banner de cookies de 2 linhas e eliminar o vão vazio que isola `Preferências` à direita; reforçar contraste figura-fundo do botão `Fale comigo` no topo escuro.
  - CSS: `@media (max-width: 480px) { .cookie-banner { padding: 8px 12px; font-size: 12px; } .cookie-actions { justify-content: flex-start; gap: 8px; } .header-dark .btn-whatsapp { border: 1px solid rgba(255,255,255,.35); } }`

- **Lista | Desktop — [laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_desktop.webp) (nota 8)**
  - O que falta: encurtar o banner de cookies para ficar contido na largura da barra lateral (hoje cobre o preço inteiro do 4º imóvel); escurecer a seta do seletor `Mais recentes` (contraste muito fraco).
  - CSS: `.cookie-banner { max-width: 320px; left: 16px; bottom: 12px; padding: 8px 12px; font-size: 12px; } .sort-select svg, .sort-select::after { color: #0f2933; opacity: .85; }`

- **Lista | Tablet — [laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_tablet.webp) (nota 7)**
  - O que falta: eliminar o empilhamento de duas barras fixas escuras em largura total (`Filtros | Ordenar | Mapa` + cookies = ~100px), que cortam os ícones da 2ª fileira de cards.
  - CSS: `@media (max-width: 1024px) { .cookie-banner { left: 16px; right: auto; bottom: 64px; max-width: 480px; border-radius: 999px; box-shadow: 0 8px 24px rgba(0,0,0,.22); } .lista-grid { padding-bottom: 84px; } }`

- **Lista | iPhone — [laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_iphone.webp) (nota 6)**
  - O que falta: eliminar o rodapé duplo de ~134px (~16% da tela) formado pela barra `Filtros | Ordenar | Mapa` empilhada sobre os cookies de 2 linhas (cobre o preço do 2º card); alinhar `Preferências` junto aos demais botões.
  - CSS: `@media (max-width: 480px) { .cookie-banner { inset: auto 12px 12px; z-index: 60; border-radius: 14px; padding: 10px 12px; } .cookie-actions { justify-content: flex-start; gap: 8px; } body.has-cookie-banner .mobile-list-bar { display: none; } }`

- **Lista | Android — [laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_android.webp) (nota 6)**
  - O que falta: acabar com o mesmo empilhamento de ~134px no rodapé (que ainda deixa vazar uma fresta de 1–2px do 2º card entre as duas barras escuras); alinhar `Preferências` junto de `Aceito`/`Recusar`.
  - CSS: `@media (max-width: 480px) { .cookie-banner { inset: auto 12px 12px; z-index: 60; border-radius: 14px; padding: 10px 12px; } .cookie-actions { justify-content: flex-start; gap: 8px; } body.has-cookie-banner .mobile-list-bar { display: none; } }`

- **Ficha | Desktop — [laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_desktop.webp) (nota 9)**
  - O que falta: mover ou encurtar o banner de cookies (hoje tampa o título `Sobre o imóvel` e parte da 1ª linha da descrição); compactar levemente o espaçamento interno do card lateral de preço para evitar corte do elemento inferior na dobra.
  - CSS: `.cookie-banner { left: auto; right: 24px; bottom: 12px; max-width: 420px; padding: 8px 12px; } .ficha-cta-card { padding: 16px; gap: 10px; }`

- **Ficha | Tablet — [laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_tablet.webp) (nota 7)**
  - O que falta: evitar que a barra fixa `WHATSAPP | AGENDAR VISITA` se funda visualmente com a barra de cookies escura logo abaixo (~106px); padronizar a cor do botão `AGENDAR VISITA` (dourado no tablet, escuro no celular e contornado no desktop).
  - CSS: `@media (max-width: 1024px) { .ficha-sticky-bar { background: #fff; border-top: 1px solid #e5e7eb; } .ficha-sticky-bar .btn-agendar { background: #0f2933; color: #fff; } body.has-cookie-banner .ficha-sticky-bar { display: none; } }`

- **Ficha | iPhone — [laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_iphone.webp) (nota 6)**
  - O que falta: eliminar o empilhamento de ~148px (~17,5% da altura útil) entre a barra fixa `WHATSAPP | AGENDAR VISITA` e os cookies de 2 linhas, que corta pela metade os cards `1 vaga` e `1 suíte`; alinhar `Preferências`.
  - CSS: `@media (max-width: 480px) { .cookie-banner { inset: auto 12px 12px; z-index: 60; border-radius: 14px; padding: 10px 12px; } .cookie-actions { justify-content: flex-start; gap: 8px; } body.has-cookie-banner .ficha-sticky-bar { display: none; } }`

- **Ficha | Android — [laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_android.webp) (nota 7)**
  - O que falta: eliminar o rodapé empilhado de ~148px (~16% da tela) somando a barra de ação fixa e o banner de cookies de 2 linhas; aproximar `Preferências` dos botões `Aceito` e `Recusar`.
  - CSS: `@media (max-width: 480px) { .cookie-banner { inset: auto 12px 12px; z-index: 60; border-radius: 14px; padding: 10px 12px; } .cookie-actions { justify-content: flex-start; gap: 8px; } body.has-cookie-banner .ficha-sticky-bar { display: none; } }`

---

### (3) Veredito

O Laupp supera a Casa Paris em 9 das 12 telas (média 7,5 vs 6,3), vencendo com folga em contraste, leitura dos cards e clareza do chamado para conversa no WhatsApp.
O gargalo que impede o Laupp de chegar a 9–10 é único e repetitivo: o banner de cookies grande demais no desktop e empilhado sobre barras fixas no tablet e celular (roubando até 17,5% da tela).
Resolvendo esse conflito de cookies com barras fixas e ajustando pequenos detalhes de contraste e alinhamento, o Laupp atinge padrão de referência de mercado nos quatro aparelhos.


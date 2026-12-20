# AGY_RESPOSTA
- status: OK
- modelo: gemini-4-neon | modo: plan | tempo: 231s
- pasta: F:\ClaudeTmp\direcao_visual\cp\eval_v9

---
### 1. Notas (Régua congelada v1)

| Página | Aparelho | Laupp | Paris |
| :--- | :--- | :---: | :---: |
| Home | Desktop | 9 | 8 |
| Home | Tablet | 8 | 8 |
| Home | iPhone | 8 | 6 |
| Home | Android | 8 | 7 |
| Lista | Desktop | 8 | 8 |
| Lista | Tablet | 6 | 8 |
| Lista | iPhone | 8 | 4 |
| Lista | Android | 8 | 7 |
| Ficha | Desktop | 9 | 7 |
| Ficha | Tablet | 7 | 8 |
| Ficha | iPhone | 8 | 6 |
| Ficha | Android | 8 | 7 |

---

### 2. O que falta para o Laupp chegar a 10

- **Home — Desktop** ([laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_desktop.webp), nota 9): banner de cookies largo demais (~52% da tela) com texto pequeno cobrindo dois cards ao mesmo tempo.
  `CSS:` `.cookie-banner { max-width: 440px; padding: 10px 16px; font-size: 0.8125rem; gap: 10px; }`
- **Home — Tablet** ([laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_tablet.webp), nota 8): pílula de cookies quase em largura total corta os bairros dos dois cards ao mesmo tempo e deixa o código/m² vazar por baixo.
  `CSS:` `@media (max-width: 1024px) { .cookie-banner { left: 16px; right: auto; max-width: 460px; bottom: 16px; } }`
- **Home — iPhone** ([laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_iphone.webp), nota 8): excesso de padding inferior no hero empurra os cards de destaque para fora da 1ª dobra; `Todos os bairros` fica rente à seta do select; `Ver todos ->` alinha no eyebrow e não no título.
  `CSS:` `@media (max-width: 640px) { .hero { padding-bottom: 24px; } .hero select { padding-right: 30px; } .section-header { align-items: flex-end; } }`
- **Home — Android** ([laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_android.webp), nota 8): mesma sobra vertical no rodapé do hero (~80px) encurtando a prévia dos cards, além do `Ver todos ->` alinhado ao eyebrow e select `Todos os bairros` justo na seta.
  `CSS:` `@media (max-width: 640px) { .hero { padding-bottom: 24px; } .hero select { padding-right: 30px; } .section-header { align-items: flex-end; } }`
- **Lista — Desktop** ([laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_desktop.webp), nota 8): banner de cookies largo sobrepõe a sidebar e corta o preço do 5º card (`...85.000`); inputs de `VALOR` e `ÁREA` sem espaço nem cantos arredondados destoam dos demais filtros.
  `CSS:` `.cookie-banner { max-width: 440px; } .filter-range { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .filter-range input { border-radius: 8px; }`
- **Lista — Tablet** ([laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_tablet.webp), nota 6): barra fixa escura (`Filtros | Ordenar | Mapa`) empilhada acima da pílula flutuante de cookies cria bloco de ~125px com ícones e textos dos cards vazando pelos cantos arredondados e por baixo.
  `CSS:` `@media (max-width: 1024px) { .cookie-banner { inset: auto 0 0 0; width: 100%; border-radius: 0; } .sticky-list-bar { bottom: var(--cookie-h, 52px); } }`
- **Lista — iPhone** ([laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_iphone.webp), nota 8): barra fixa `Filtros | Ordenar | Mapa` e barra de cookies empilhadas na mesma cor escura (~110px) fundem controles de busca com o aviso legal e roubam área útil.
  `CSS:` `@media (max-width: 640px) { .cookie-banner { background: #163240; border-top: 1px solid rgba(255,255,255,.18); padding: 8px 12px; } .sticky-list-bar { height: 46px; } }`
- **Lista — Android** ([laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_android.webp), nota 8): mesmo bloco fixo duplo escuro (~110px) no rodapé sem contraste suficiente entre a barra de ações e o aviso de cookies.
  `CSS:` `@media (max-width: 640px) { .cookie-banner { background: #163240; border-top: 1px solid rgba(255,255,255,.18); padding: 8px 12px; } .sticky-list-bar { height: 46px; } }`
- **Ficha — Desktop** ([laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_desktop.webp), nota 9): banner de cookies largo demais (~52% da tela) cobre o título "Sobre o imóvel" e o início da descrição com tipografia pequena.
  `CSS:` `.cookie-banner { max-width: 440px; padding: 10px 16px; font-size: 0.8125rem; }`
- **Ficha — Tablet** ([laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_tablet.webp), nota 7): barra fixa `WHATSAPP | AGENDAR VISITA` empilhada sobre a pílula flutuante de cookies deixa texto da descrição vazar nas bordas inferiores e ocupa ~135px.
  `CSS:` `@media (max-width: 1024px) { .cookie-banner { inset: auto 0 0 0; width: 100%; border-radius: 0; } .sticky-cta-bar { bottom: var(--cookie-h, 52px); } }`
- **Ficha — iPhone** ([laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_iphone.webp), nota 8): empilhamento da barra fixa de CTAs com a barra de cookies consome ~118px (~14% da tela) e a aba `Financiamento` sofre fade bem em cima da última letra.
  `CSS:` `@media (max-width: 640px) { .sticky-cta-bar, .cookie-banner { padding: 8px 12px; } .detail-tabs { gap: 18px; padding-right: 28px; } }`
- **Ficha — Android** ([laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_android.webp), nota 8): mesmo empilhamento de duas barras fixas (~118px) no rodapé e corte em fade na letra final da aba `Financiamento`.
  `CSS:` `@media (max-width: 640px) { .sticky-cta-bar, .cookie-banner { padding: 8px 12px; } .detail-tabs { gap: 18px; padding-right: 28px; } }`

---

### 3. Veredito

O Laupp supera a Casa Paris na média geral (7,9 contra 7,0), com vantagem clara em contraste, leitura de atributos com rótulo, primeira dobra da ficha no desktop e chamado explícito para conversa (`Fale comigo` / `CONVERSAR NO WHATSAPP`), enquanto a referência sofre cortes sérios no iPhone (contador, breadcrumb e banner de cookies/botões) e sobreposição do FAB do WhatsApp.
O único ponto em que a Casa Paris vence com folga é no tablet em Lista e Ficha, onde o Laupp empilha uma barra fixa inteira acima de uma pílula flutuante de cookies e deixa o conteúdo vazar pelos cantos.
Corrigindo o componente de cookies (largura compacta no desktop, barra inteira ancorada no tablet e altura enxuta no celular) junto ao ajuste de padding do hero móvel, o Laupp fica pronto para brigar por 9–10 em todas as telas.


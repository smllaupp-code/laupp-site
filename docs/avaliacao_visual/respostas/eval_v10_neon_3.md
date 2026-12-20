# AGY_RESPOSTA
- status: OK
- modelo: gemini-4-neon | modo: plan | tempo: 246s
- pasta: F:\ClaudeTmp\direcao_visual\cp\eval_v10

---
### (1) Tabela comparativa (Régua congelada v1)

| Página | Aparelho | Laupp | Paris |
| :--- | :--- | :---: | :---: |
| Home | Desktop (1440) | 8 | 8 |
| Home | Tablet (820x1180) | 8 | 7 |
| Home | iPhone (390x844) | 6 | 5 |
| Home | Android (412x915) | 7 | 7 |
| Lista | Desktop (1440) | 7 | 7 |
| Lista | Tablet (820x1180) | 7 | 7 |
| Lista | iPhone (390x844) | 6 | 4 |
| Lista | Android (412x915) | 6 | 6 |
| Ficha | Desktop (1440) | 9 | 7 |
| Ficha | Tablet (820x1180) | 8 | 8 |
| Ficha | iPhone (390x844) | 6 | 5 |
| Ficha | Android (412x915) | 7 | 7 |

---

### (2) O que falta para 10 no Laupp (por tela)

- **Home — Desktop (1440)** ([laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_desktop.webp)) — nota 8:
  - Banner de cookies largo demais sobrepondo os 2 primeiros cards; botão verde `Fale comigo` com contraste discreto de borda sobre o azul-petróleo do topo.
  - CSS: `.cookie-banner { max-width: 440px; padding: 8px 14px; font-size: 12px; } .header-hero .btn-whats { border: 1px solid rgba(255,255,255,.35); }`

- **Home — Tablet (820x1180)** ([laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_tablet.webp)) — nota 8:
  - Espaço vertical excessivo entre título e bairro nos cards de destaque (empurra as informações extras para fora da dobra); contorno discreto do `Fale comigo` no topo escuro.
  - CSS: `.home-card .card-body { gap: 4px; } .home-card .card-title { margin-bottom: 2px; } .header-hero .btn-whats { border: 1px solid rgba(255,255,255,.35); }`

- **Home — iPhone (390x844)** ([laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_iphone.webp)) — nota 6:
  - Banner de cookies em 2 linhas (~82px) corta o título `Imóveis em destaque`; link `Preferências` desalinhado abaixo do centro dos botões; `Todos os bairros` encostado na seta do select.
  - CSS: `.hero { padding-block: 16px 20px; } .hero select { padding-right: 28px; font-size: 13px; } .cookie-banner { padding: 8px 12px; } .cookie-actions { align-items: center; }`

- **Home — Android (412x915)** ([laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_android.webp)) — nota 7:
  - Banner de cookies alto (2 linhas) avançando sobre os cards, com `Preferências` desalinhado na vertical; select `Bairro` ainda apertado junto à seta.
  - CSS: `.cookie-banner { padding: 8px 12px; } .cookie-actions { display: flex; align-items: center; } .hero select { padding-right: 28px; }`

- **Lista — Desktop (1440)** ([laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_desktop.webp)) — nota 7:
  - Banner de cookies cobre o preço (`R$ 285.000`) e o contador (`1/5`) do 4º card; coluna `Banheiros` fica mais colada à borda direita que `Área` à esquerda; campos `Mín.`/`Máx.` colados sem respiro.
  - CSS: `.cookie-banner { max-width: 300px; left: 16px; padding: 8px 12px; } .card-specs { padding-inline: 12px; } .filter-range { gap: 8px; }`

- **Lista — Tablet (820x1180)** ([laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_tablet.webp)) — nota 7:
  - Duas barras fixas escuras empilhadas no rodapé (`Filtros | Ordenar | Mapa` + cookies = ~96px) cortam os ícones da 2ª linha de cards e se fundem num bloco visual pesado.
  - CSS: `@media (min-width: 768px) { .mobile-list-bar { position: static; margin: 0 0 16px; border-radius: 10px; } }`

- **Lista — iPhone (390x844)** ([laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_iphone.webp)) — nota 6:
  - Empilhamento de barras fixas escuras (`Filtros | Ordenar | Mapa` + cookies em 2 linhas = ~132px, ~16% da tela) sufoca a área de leitura; `Preferências` desalinhado na vertical.
  - CSS: `.has-cookie-banner .mobile-list-bar { position: static; margin: 0 16px 12px; border-radius: 10px; } .cookie-actions { align-items: center; }`

- **Lista — Android (412x915)** ([laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_android.webp)) — nota 6:
  - Mesmo bloco duplo escuro (~132px) no rodapé, com fresta de ~2px vazando texto do card entre `Filtros | Ordenar | Mapa` e o banner de cookies; `Preferências` desalinhado.
  - CSS: `.has-cookie-banner .mobile-list-bar { position: static; margin: 0 16px 12px; border-radius: 10px; } .cookie-banner { bottom: 0; } .cookie-actions { align-items: center; }`

- **Ficha — Desktop (1440)** ([laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_desktop.webp)) — nota 9:
  - Único defeito visível: o banner de cookies flutuante no canto inferior esquerdo cobre por completo o subtítulo `Sobre o imóvel`.
  - CSS: `.ficha-hero { max-height: 360px; } .cookie-banner { max-width: 440px; bottom: 10px; padding: 6px 12px; }`

- **Ficha — Tablet (820x1180)** ([laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_tablet.webp)) — nota 8:
  - Barra fixa de CTA (`WHATSAPP` + `AGENDAR VISITA`) usa fundo escuro igual ao banner de cookies abaixo dela (~105px contínuos sem respiro), destoando da barra clara do mobile.
  - CSS: `.ficha-sticky-cta { background: #fff; border-top: 1px solid #e2e8f0; padding: 8px 16px; } .ficha-sticky-cta .btn-visit { background: #0f2933; color: #fff; }`

- **Ficha — iPhone (390x844)** ([laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_iphone.webp)) — nota 6:
  - Barra fixa de CTA + banner de cookies em 2 linhas somam ~145px (~17% da tela) e cortam ao meio os cards `1 vaga` e `1 suíte`; `Preferências` desalinhado na vertical.
  - CSS: `.has-cookie-banner .ficha-sticky-cta { display: none; } .cookie-banner { padding: 8px 12px; } .cookie-actions { align-items: center; }`

- **Ficha — Android (412x915)** ([laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_android.webp)) — nota 7:
  - Mesmo empilhamento pesado (~145px) de barra fixa de CTA + banner de cookies em 2 linhas na primeira visita, com `Preferências` fora do centro vertical.
  - CSS: `.has-cookie-banner .ficha-sticky-cta { display: none; } .cookie-banner { padding: 8px 12px; } .cookie-actions { align-items: center; }`

---

### (3) Veredito

O Laupp já supera ou empata com a Casa Paris em todas as 12 telas (média 7,1 vs 6,5), destacando-se em tipografia, ausência de cortes horizontais no mobile e clareza muito superior no chamado para conversa via WhatsApp.
O único grande bloqueio para encostar na nota 10 é o comportamento da primeira visita com cookies abertos — especialmente o empilhamento de duas barras fixas no rodapé (130–145px no mobile) e o banner largo que cobre preço/títulos no desktop.
Resolvendo a convivência entre banner de cookies e barras fixas (além do alinhamento de `Preferências` e do espaço interno dos cards da Home no tablet), o Laupp entra facilmente em padrão de referência de mercado.


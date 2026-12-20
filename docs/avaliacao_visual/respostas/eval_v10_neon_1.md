# AGY_RESPOSTA
- status: OK
- modelo: gemini-4-neon | modo: plan | tempo: 257s
- pasta: F:\ClaudeTmp\direcao_visual\cp\eval_v10

---
### 1. Tabela de notas (Régua congelada v1)

| Pagina | Aparelho | Laupp | Paris |
|---|---|---:|---:|
| home | desktop | 8 | 7 |
| home | tablet | 8 | 7 |
| home | iphone | 7 | 5 |
| home | android | 8 | 6 |
| lista | desktop | 7 | 7 |
| lista | tablet | 6 | 8 |
| lista | iphone | 6 | 4 |
| lista | android | 6 | 6 |
| ficha | desktop | 8 | 6 |
| ficha | tablet | 7 | 6 |
| ficha | iphone | 7 | 5 |
| ficha | android | 7 | 6 |

---

### 2. O que falta para 10 em cada tela do Laupp

1. **home / desktop** — [laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_desktop.webp) *(nota 8)*
   - **Falta para 10:** banner de cookies largo demais cruzando do 1º para o 2º card; contraste suave nos rótulos dourados da busca (`Tipo de imóvel`, `Bairro`, `Quartos`, `Valor`) e no chapéu `SELEÇÃO EM PRAIA GRANDE`.
   - **CSS (1 linha):** `.cookie-banner{max-width:440px;padding:8px 14px;gap:8px;font-size:12px} .hero-search label,.section-eyebrow{color:#5c4a21}`

2. **home / tablet** — [laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_tablet.webp) *(nota 8)*
   - **Falta para 10:** barra de cookies em largura total ocupando a base inteira sobre os dois cards e com links sem padrão (`Privacidade` sem sublinhado vs `Preferências` sublinhado); contraste suave nos rótulos dourados da busca.
   - **CSS (1 linha):** `.cookie-banner{left:16px;right:auto;bottom:16px;max-width:460px;border-radius:999px} .cookie-banner a{text-decoration:underline;font-weight:600} .hero-search label{color:#5c4a21}`

3. **home / iphone** — [laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_iphone.webp) *(nota 7)*
   - **Falta para 10:** banner de cookies alto em 2 linhas cortando ao meio o título `Imóveis em destaque` e isolando `Preferências` à direita; texto `Todos os bairros` muito apertado contra a seta em 390px e rótulos dourados suaves.
   - **CSS (1 linha):** `.cookie-banner{padding:8px 12px;gap:6px;justify-content:flex-start} .hero-search select{padding-right:28px;font-size:13px} .hero-search label{color:#5c4a21}`

4. **home / android** — [laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_home_android.webp) *(nota 8)*
   - **Falta para 10:** banner de cookies em 2 linhas com `Preferências` isolado à direita e diferença visual entre `Privacidade` e `Preferências`; contraste suave nos rótulos dourados da busca.
   - **CSS (1 linha):** `.cookie-banner{padding:8px 12px;gap:8px;justify-content:flex-start} .cookie-banner a{text-decoration:underline;font-weight:600} .hero-search label{color:#5c4a21}`

5. **lista / desktop** — [laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_desktop.webp) *(nota 7)*
   - **Falta para 10:** banner de cookies largo tampando o rodapé da coluna de filtros e o preço (`R$ 285.000`) do 1º card da 2ª linha; mistura de estilos na lateral (`APARTAMENTO`/`KITNET` e `QUARTOS` apagados vs `DISTÂNCIA DA PRAIA` escuro e grande).
   - **CSS (1 linha):** `.cookie-banner{max-width:420px;left:auto;right:20px;bottom:16px} .filter-chip,.filter-circle{color:#0f2533;border-color:#cbd5e1;font-weight:600;border-radius:8px}`

6. **lista / tablet** — [laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_tablet.webp) *(nota 6)*
   - **Falta para 10:** dupla barra fixa escura empilhada na base (`Filtros | Ordenar | Mapa` colada nos cookies), comendo ~100px e cortando ícones dos cards (em 820px filtros cabem inline no topo); contraste suave no selo `~80 m da praia`.
   - **CSS (1 linha):** `@media(min-width:768px){.list-bottom-bar{position:static;background:transparent;color:#0f2533;margin:0 0 16px}} .beach-badge{color:#165b33;background:#e6f4ec}`

7. **lista / iphone** — [laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_iphone.webp) *(nota 6)*
   - **Falta para 10:** dupla barra fixa escura na base (~132px, ~16% da tela) fundindo `Filtros | Ordenar | Mapa` com o banner de cookies de 2 linhas; `Preferências` isolado à direita e links de cookies sem padrão.
   - **CSS (1 linha):** `.list-bottom-bar{position:static;margin:0 0 12px;border-radius:10px} .cookie-banner{padding:8px 12px;gap:6px;justify-content:flex-start} .cookie-banner a{text-decoration:underline}`

8. **lista / android** — [laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_lista_android.webp) *(nota 6)*
   - **Falta para 10:** dupla barra fixa escura (~132px) com fresta de 1–2px deixando vazar texto da página entre a barra `Filtros | Ordenar | Mapa` e os cookies; links de cookies inconsistentes e `Preferências` isolado.
   - **CSS (1 linha):** `.list-bottom-bar{position:static;margin:0 0 12px;border-radius:10px} .cookie-banner{bottom:0;border-top:1px solid rgba(255,255,255,.14);padding:8px 12px;justify-content:flex-start}`

9. **ficha / desktop** — [laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_desktop.webp) *(nota 8)*
   - **Falta para 10:** banner de cookies largo cobrindo o título `Sobre o imóvel` no canto inferior esquerdo; subrótulos dourados dos cards de atributos (`área útil`, `quartos`, etc.) com contraste suave sobre branco.
   - **CSS (1 linha):** `.cookie-banner{max-width:420px;bottom:14px;left:14px;padding:8px 14px;font-size:12px} .spec-card-label{color:#5c4a21}`

10. **ficha / tablet** — [laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_tablet.webp) *(nota 7)*
    - **Falta para 10:** dupla barra fixa escura fundida na base (~110px) onde o botão areia `AGENDAR VISITA` compete visualmente com o botão areia `Aceito` dos cookies logo abaixo; subrótulos dourados suaves nos atributos.
    - **CSS (1 linha):** `.ficha-sticky-cta{background:#fff;border-top:1px solid #e2e8f0;box-shadow:0 -4px 12px rgba(0,0,0,.06)} .ficha-sticky-cta .btn-visit{background:#0f2533;color:#fff} .spec-card-label{color:#5c4a21}`

11. **ficha / iphone** — [laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_iphone.webp) *(nota 7)*
    - **Falta para 10:** dupla barra fixa alta na base (~142px, ~17% da tela) somando CTAs + cookies em 2 linhas e cortando a 2ª linha de atributos (`vaga`, `suíte`); banner de cookies desalinhado e botão de WhatsApp repetido no topo e na base.
    - **CSS (1 linha):** `.ficha-sticky-cta{padding:8px 12px} .cookie-banner{padding:6px 12px;gap:6px;font-size:12px;justify-content:flex-start} .cookie-banner a{text-decoration:underline} .spec-card-label{color:#5c4a21}`

12. **ficha / android** — [laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v10/laupp_ficha_android.webp) *(nota 7)*
    - **Falta para 10:** dupla barra fixa alta na base (~142px) empilhando CTAs + cookies em 2 linhas (com WhatsApp repetido no topo e na base); `Preferências` isolado à direita, links de cookies inconsistentes e subrótulos dourados suaves.
    - **CSS (1 linha):** `.ficha-sticky-cta{padding:8px 12px} .cookie-banner{padding:6px 12px;gap:6px;font-size:12px;justify-content:flex-start} .cookie-banner a{text-decoration:underline} .spec-card-label{color:#5c4a21}`

---

### 3. Veredito

O Laupp supera a Casa Paris na maioria das telas (média 7,1 vs 6,1), com clara vantagem em hierarquia acima da dobra, contraste geral, ausência de cortes de texto e chamado direto para conversa no WhatsApp.
O que ainda impede o Laupp de chegar a 9–10 é quase concentrado no rodapé: o empilhamento de duas barras fixas na lista e na ficha (chegando a ~142px no celular), a largura/altura do banner de cookies e pequenos ajustes de contraste nos textos dourados e filtros laterais.
A Casa Paris vence apenas na lista em tablet (por manter filtros no topo sem barra dupla), mas perde terreno no celular por cortes e sobreposições graves (texto `3.296 imóv`, breadcrumb e cookies/WhatsApp tapando botões).


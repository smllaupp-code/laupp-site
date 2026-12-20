# AGY_RESPOSTA
- status: OK
- modelo: gemini-4-neon | modo: plan | tempo: 262s
- pasta: F:\ClaudeTmp\direcao_visual\cp\eval_v8

---
### 1) Notas comparativas (Régua Congelada v1)

| Página | Aparelho | Laupp | Paris |
| :--- | :--- | :---: | :---: |
| Home | Desktop (1440) | 8 | 8 |
| Home | Tablet (820×1180) | 7 | 8 |
| Home | iPhone (390×844) | 8 | 6 |
| Home | Android (412×915) | 9 | 8 |
| Lista | Desktop (1440) | 7 | 8 |
| Lista | Tablet (820×1180) | 4 | 8 |
| Lista | iPhone (390×844) | 4 | 5 |
| Lista | Android (412×915) | 4 | 8 |
| Ficha | Desktop (1440) | 8 | 7 |
| Ficha | Tablet (820×1180) | 5 | 8 |
| Ficha | iPhone (390×844) | 5 | 6 |
| Ficha | Android (412×915) | 5 | 8 |

---

### 2) O que falta para o Laupp chegar a 10 (por tela exata)

- **Home — Desktop (1440)** — [laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_home_desktop.webp) *(nota 8)*
  - Banner de cookies largo demais (~53% da tela), avançando sobre 2 cards; texto "Todos os bairros" muito próximo da seta do select e rótulos dos filtros com contraste um pouco suave no branco.
  - **CSS (1 linha):** `.cookie-banner { max-width: 440px; padding: 8px 14px; } .hero-search select { padding-right: 34px; } .hero-search label { color: #3d3114; }`

- **Home — Tablet (820×1180)** — [laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_home_tablet.webp) *(nota 7)*
  - Banner de cookies ocupa quase toda a largura (~92%), corta ao meio os bairros dos 2 cards e deixa "Cód." vazando por baixo; caixa de busca e barra `# CÓDIGO` ficam levemente deslocadas para a esquerda em relação ao título centralizado.
  - **CSS (1 linha):** `.hero-search-wrap { margin-inline: auto; width: min(100%, 720px); } .cookie-banner { max-width: 460px; left: 16px; right: auto; bottom: 16px; }`

- **Home — iPhone (390×844)** — [laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_home_iphone.webp) *(nota 8)*
  - Excesso de espaço escuro na base do hero empurra os cards para fora da primeira dobra e cola o título "Imóveis em destaque" no topo do banner de cookies; "Todos os bairros" quase encosta na seta.
  - **CSS (1 linha):** `.hero { padding-bottom: 24px; } .hero-search select { padding-right: 28px; font-size: 14px; }`

- **Home — Android (412×915)** — [laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_home_android.webp) *(nota 9)*
  - Respiro escuro inferior do hero ainda um pouco alto (limita a prévia do 1º card) e folga interna apertada à direita no select de bairro.
  - **CSS (1 linha):** `.hero { padding-bottom: 24px; } .hero-search select { padding-right: 30px; }`

- **Lista — Desktop (1440)** — [laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_lista_desktop.webp) *(nota 7)*
  - Banner de cookies largo (~53% da tela) invade a grade de imóveis, oculta o preço do 4º card e corta o "R$" do 5º card; filtros inativos e campos `Mín.`/`Máx.` têm contraste leve e falta atalho visível de "Limpar".
  - **CSS (1 linha):** `.cookie-banner { max-width: 380px; left: 16px; bottom: 16px; } .filters-sidebar input, .filters-sidebar button { border-color: #cbd5e1; color: #334155; }`

- **Lista — Tablet (820×1180)** — [laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_lista_tablet.webp) *(nota 4)*
  - Banner de cookies cobre totalmente a barra fixa inferior de filtros/ordenação (sobram pontas escuras vazando dos lados) e não há botão de filtrar/ordenar no topo, bloqueando a filtragem na primeira visita; cookie também corta os rótulos dos cards inferiores.
  - **CSS (1 linha):** `.has-bottom-bar .cookie-banner { bottom: calc(var(--bottom-bar-h, 64px) + 12px); max-width: 460px; left: 16px; right: auto; }`

- **Lista — iPhone (390×844)** — [laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_lista_iphone.webp) *(nota 4)*
  - Banner de cookies fica em cima da barra fixa inferior de filtros/ordenação (só ~4px e os divisores verticais aparecem acima dele) e não existe filtro/ordenação no topo, deixando a lista sem filtro visível na primeira visita.
  - **CSS (1 linha):** `.has-bottom-bar .cookie-banner { bottom: var(--bottom-bar-h, 56px); z-index: 40; } main { padding-bottom: 120px; }`

- **Lista — Android (412×915)** — [laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_lista_android.webp) *(nota 4)*
  - Mesmo problema do iPhone: barra fixa inferior de filtros/ordenação fica encoberta pelo banner de cookies com filetes verticais vazando acima dele, sem alternativa de filtro no topo.
  - **CSS (1 linha):** `.has-bottom-bar .cookie-banner { bottom: var(--bottom-bar-h, 56px); z-index: 40; } main { padding-bottom: 120px; }`

- **Ficha — Desktop (1440)** — [laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_ficha_desktop.webp) *(nota 8)*
  - Banner de cookies largo (~53% da tela) tampa totalmente o título "Sobre o imóvel" e deixa a primeira linha da descrição vazando por baixo da pílula; falta um botão discreto de compartilhar junto à foto/topo.
  - **CSS (1 linha):** `.cookie-banner { max-width: 420px; left: 16px; bottom: 16px; padding: 8px 14px; }`

- **Ficha — Tablet (820×1180)** — [laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_ficha_tablet.webp) *(nota 5)*
  - Banner de cookies cobre totalmente a barra fixa inferior de conversão (botão verde do WhatsApp e botão escuro de agendamento ficam vazando pelas laterais atrás do cookie), gerando colisão direta de camadas fixas.
  - **CSS (1 linha):** `.has-bottom-bar .cookie-banner { bottom: calc(var(--bottom-bar-h, 68px) + 12px); max-width: 460px; left: 16px; right: auto; }`

- **Ficha — iPhone (390×844)** — [laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_ficha_iphone.webp) *(nota 5)*
  - Banner de cookies sobrepõe completamente os dois botões da barra fixa inferior (sobram apenas ~4px arredondados verde e azul-escuro vazando acima do aviso de cookies).
  - **CSS (1 linha):** `.has-bottom-bar .cookie-banner { bottom: var(--bottom-bar-h, 64px); z-index: 40; } main { padding-bottom: 128px; }`

- **Ficha — Android (412×915)** — [laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v8/laupp_ficha_android.webp) *(nota 5)*
  - Mesma colisão do iPhone: barra fixa inferior de conversão (WhatsApp + Agendar visita) encoberta pelo banner de cookies, com filetes coloridos vazando acima e cortando a primeira linha de "Sobre o imóvel".
  - **CSS (1 linha):** `.has-bottom-bar .cookie-banner { bottom: var(--bottom-bar-h, 64px); z-index: 40; } main { padding-bottom: 128px; }`

---

### 3) Veredito

O Laupp já supera o Casa Paris em clareza do chamado para conversa (`Fale comigo` no topo e `Conversar no WhatsApp` acima da dobra na ficha desktop), tipografia e visual da Home mobile (média Home: 8,0 vs 7,5).
Porém, perde no placar geral (média 6,2 vs 7,3) por um único bug estrutural grave: em Lista e Ficha (tablet, iPhone e Android), o banner de cookies tampa completamente a barra fixa inferior de filtros/conversão, além de ser largo demais no desktop/tablet.
Corrigindo o posicionamento do banner de cookies acima da barra fixa, reduzindo sua largura e centralizando a busca no tablet, o Laupp passa a liderar com folga em quase todas as telas.


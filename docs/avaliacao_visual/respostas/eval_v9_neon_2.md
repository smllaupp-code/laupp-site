# AGY_RESPOSTA
- status: OK
- modelo: gemini-4-neon | modo: plan | tempo: 242s
- pasta: F:\ClaudeTmp\direcao_visual\cp\eval_v9

---
### 1) Tabela comparativa (Régua congelada v1)

| Página | Aparelho | Laupp | Paris |
| :--- | :--- | :---: | :---: |
| Home | Desktop (1440) | 8 | 8 |
| Home | Tablet (820x1180) | 8 | 8 |
| Home | iPhone (390x844) | 8 | 6 |
| Home | Android (412x915) | 9 | 7 |
| Lista | Desktop (1440) | 8 | 8 |
| Lista | Tablet (820x1180) | 6 | 8 |
| Lista | iPhone (390x844) | 7 | 4 |
| Lista | Android (412x915) | 7 | 7 |
| Ficha | Desktop (1440) | 8 | 6 |
| Ficha | Tablet (820x1180) | 6 | 6 |
| Ficha | iPhone (390x844) | 7 | 5 |
| Ficha | Android (412x915) | 7 | 6 |

---

### 2) O que falta para o Laupp chegar a 10 (por tela)

- **[laupp_home_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_desktop.webp)** (nota 8): Banner de cookies largo demais (~750px) cobre 2 cards ao mesmo tempo e deixa fresta embaixo; monograma `SL` tem contraste discreto no topo escuro.  
  CSS: `.cookie-banner { max-width: 420px; bottom: 0; border-radius: 12px 12px 0 0; } .brand-monogram { color: #e8c77a; }`

- **[laupp_home_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_tablet.webp)** (nota 8): Banner de cookies quase de ponta a ponta (~92%) flutua em cima do bairro nos 2 cards, com `Cód.` e `R$/m²` vazando por baixo.  
  CSS: `@media (max-width: 1024px) { .cookie-banner { left: 16px; right: auto; max-width: 440px; bottom: 0; border-radius: 12px 12px 0 0; } }`

- **[laupp_home_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_iphone.webp)** (nota 8): Texto `Todos os bairros` encosta na seta do select; link `Ver todos →` fica alto junto ao chapéu `SELEÇÃO EM PRAIA GRANDE` em vez da linha do título `Imóveis em destaque`.  
  CSS: `@media (max-width: 480px) { .hero-select { padding-right: 34px; font-size: 0.9rem; } .section-header { align-items: flex-end; } }`

- **[laupp_home_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_home_android.webp)** (nota 9): Apenas o alinhamento vertical de `Ver todos →` preso ao topo do cabeçalho da seção em vez da base de `Imóveis em destaque` e leve folga no select `Bairro`.  
  CSS: `.section-header { align-items: flex-end; } .hero-select { padding-right: 34px; }`

- **[laupp_lista_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_desktop.webp)** (nota 8): Banner de cookies largo atravessa a sidebar, o 4º card e corta o preço do 5º card (`R$ 485.000` vira `.85.000`).  
  CSS: `.cookie-banner { max-width: 360px; left: 16px; bottom: 0; flex-wrap: wrap; border-radius: 12px 12px 0 0; }`

- **[laupp_lista_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_tablet.webp)** (nota 6): Pilha dupla no rodapé (barra fixa `Filtros | Ordenar | Mapa` flutuando acima do banner largo de cookies), somando ~125px e vazando pedaços dos cards nas frestas entre e abaixo das barras.  
  CSS: `@media (max-width: 1024px) { .list-toolbar-sticky { position: static; margin-bottom: 16px; } .cookie-banner { left: 0; right: 0; bottom: 0; border-radius: 0; max-width: 100%; } }`

- **[laupp_lista_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_iphone.webp)** (nota 7): Pilha dupla fixa de ~106px no rodapé (`Filtros | Ordenar | Mapa` colada em cima da barra de cookies) consome área nobre e corta `R$ 550.000` do 2º card.  
  CSS: `body.has-cookie-banner .list-toolbar-sticky { position: static; border-radius: 10px; margin: 0 16px 16px; }`

- **[laupp_lista_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_lista_android.webp)** (nota 7): Mesmo empilhamento fixo de ~106px no rodapé (`Filtros | Ordenar | Mapa` sobre a barra de cookies), cortando o título do 2º card.  
  CSS: `body.has-cookie-banner .list-toolbar-sticky { position: static; border-radius: 10px; margin: 0 16px 16px; }`

- **[laupp_ficha_desktop.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_desktop.webp)** (nota 8): Banner de cookies largo tampa completamente o subtítulo `Sobre o imóvel` e corta a 1ª linha da descrição, deixando texto vazar por baixo.  
  CSS: `.cookie-banner { max-width: 380px; left: 16px; bottom: 0; border-radius: 12px 12px 0 0; }`

- **[laupp_ficha_tablet.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_tablet.webp)** (nota 6): Barra fixa `WHATSAPP / AGENDAR VISITA` empilhada acima do banner largo e flutuante de cookies (~135px juntos), com texto da descrição vazando abaixo da pílula; além de repetir o botão verde de WhatsApp do topo.  
  CSS: `@media (max-width: 1024px) { body.has-cookie-banner .ficha-sticky-cta { display: none; } .cookie-banner { left: 0; right: 0; bottom: 0; border-radius: 0; max-width: 100%; } }`

- **[laupp_ficha_iphone.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_iphone.webp)** (nota 7): Pilha dupla fixa de ~118px no rodapé (CTAs + barra de cookies) corta a 2ª linha de especificações (`1 vaga`, `1 suíte`) e duplica o botão verde de WhatsApp já visível no topo.  
  CSS: `@media (max-width: 768px) { body.has-cookie-banner .ficha-sticky-cta { display: none; } }`

- **[laupp_ficha_android.webp](file:///F:/ClaudeTmp/direcao_visual/cp/eval_v9/laupp_ficha_android.webp)** (nota 7): Mantém a pilha dupla fixa de ~118px no rodapé na primeira visita e repete dois botões verdes de WhatsApp simultâneos (`Fale comigo` no topo e `WHATSAPP` embaixo).  
  CSS: `@media (max-width: 768px) { body.has-cookie-banner .ficha-sticky-cta { display: none; } }`

---

### 3) Veredito

O Laupp já supera a Casa Paris na média geral (7,4 contra 6,6), vencendo com folga em hierarquia, tipografia, leitura das especificações, ficha acima da dobra e clareza do chamado para WhatsApp, além de não ter os cortes de tela do Paris no iPhone.
O que impede o Laupp de atingir nota 9–10 de forma consistente é um único problema estrutural de primeira visita: o banner de cookies largo/flutuante e o empilhamento de duas barras fixas no rodapé (especialmente no tablet da Lista e da Ficha).
Compactar o banner de cookies no desktop/tablet e impedir que barras fixas inferiores fiquem empilhadas enquanto o aviso de cookies estiver aberto coloca o Laupp em patamar de referência de mercado.


# Tarefa: levar o visual do site Laupp (Astro) ao nivel da Casa Paris, usando os PRINCIPIOS dela
Pasta de trabalho: este repositorio (ramo laupp-core-visual-cp). NAO copiar marca, logo, textos nem cores da Casa Paris. Manter marca Laupp: logo SL (ja no header), marinho (#0e2a38 e tons do site) e dourado (#b08d3c). Nao mexer em src/lib, dados, API, testes, nem remover SEO (um unico h1, schema, canonical).
Como: criar src/styles/cp_nivel.css (importar POR ULTIMO em src/layouts/Base.astro, depois de laupp_v8_celular.css) e fazer so os ajustes minimos de marcacao necessarios em src/components/BuscaHero.astro, CardImovel.astro, Carrossel.astro, src/pages/index.astro. Os CSS antigos (casaparis_1120.css, laupp_v7_busca.css etc.) ficam; sobrescreva com seletores igual ou mais especificos.
## HOME (desktop 1440, tablet 820, celular 390/412)
1. Hero: fundo ESCURO elegante (gradiente marinho sobre a foto, ~70-80% no topo), titulo branco em sans moderna grande, menu do topo branco legivel (contraste >= 4.5).
2. Cartao de busca na 1a tela: abas "Quero comprar" | "Quero vender" (vender = link /anuncie-seu-imovel; hoje aponta para /vender-imovel-praia-grande: trocar); campos Tipo, Bairro, Quartos e Valor como selects com SETA (chevron) visivel, rotulo pequeno em maiusculas acima, caixa com borda; botao largo "Ver N imoveis" (N = contagem real que o componente ja recebe em `total`) em marinho; no celular os 4 campos em grade 2x2 (nada de "Mais filtros" escondendo Quartos/Valor: mostrar todos).
3. Faixa de busca por CODIGO em destaque logo abaixo do cartao: fundo dourado/areia da marca, selo "# CODIGO", texto "Ja tem o codigo do imovel?", campo + botao "Ver" (reaproveite o formulario/handler de codigo que ja existe no BuscaHero).
4. Secao de destaques: sobretitulo pequeno dourado, titulo sans, link "Ver todos", carrossel com SETAS (botoes anterior/proximo circulares sobrepostos nas bordas no desktop/tablet; no celular rolagem com snap e pedaco do proximo card aparecendo).
5. Cartoes (CardImovel): foto grande 4:3 com cantos 12px; PRECO sobre a foto no canto inferior (texto branco com degradê escuro); selos pequenos (ex.: Mobiliado, Varanda gourmet, Perto da praia) no topo da foto; linha "a N m da praia" quando imovel.distanciaMar existir (so se existir, nunca estimar); selo "Baixou R$ X" SOMENTE se o dado de queda de preco existir no objeto (verifique src/lib/modelo.ts; se nao existir, nao invente: deixe o CSS/slot pronto e avise); embaixo: titulo, bairro, icones de quartos/banheiros/vagas/m2.
6. Tipografia: sans moderna (Montserrat ja carregada) em titulos e corpo; manter o serif apenas no logotipo.
## LISTAGEM (/imoveis) e FICHA (/imovel/<slug>)
7. Listagem: barra de filtros com selects com seta, mesmo visual do hero claro; grade de cartoes igual a da home (preco sobre a foto); contagem "N imoveis" visivel.
8. Ficha: galeria grande no topo, preco grande, barra fixa no celular com WhatsApp + Agendar visita (ja existe: preservar), abas/secoes com respiro, tipografia sans.
## Regras
- Responsivo sem rolagem lateral em 390, 412, 820 e 1440. Alvos de toque >= 44px. Foco visivel.
- Nao quebrar testes: apos terminar rode `npm test` e informe o resultado (ha 1 falha conhecida REV20 por falta de dist/).
- Escreva ao final um resumo curto (arquivos tocados, o que ficou de fora e por que).

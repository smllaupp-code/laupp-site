// Curadoria editorial do site (editar aqui, sem mexer nas páginas).

// FOTO DO HERO da home: foto AÉREA da orla, de licença livre (Unsplash License: uso comercial permitido, sem obrigação de
// crédito). Fonte, autor e data em docs/FOTO_HERO_LICENCA.md. Arquivos otimizados em public/v/ (WebP). Para trocar por foto
// própria (drone do Samuel): gere as duas larguras (1920 e 960, WebP, ≤200 KB e ≤90 KB), coloque em public/v/ e mude os
// caminhos abaixo. Proporção 24:11, o recorte da faixa central é feito por CSS (object-position).
// LOTE 2 (08/11/2026): foto nova do hero (Pexels 31643654, licença Pexels, uso comercial livre; ver midia_laupp/hero_candidatas_2026-11-06/CREDITOS_HERO.md).
// Recorte 16:9 para PC (800/960/1920 em AVIF e WebP) e recorte vertical 800x1200 para celular. Nomes com hash do conteúdo (cache novo).
export const HERO_FOTO_A = {
  src1920: '/v/hero-orla-1920.d9cb508edf.webp',
  src960: '/v/hero-orla-960.51f9dd2a24.webp',
  src800: '/v/hero-orla-800.042e8d2810.webp',
  avif1920: '/v/hero-orla-1920.de78d0c817.avif',
  avif960: '/v/hero-orla-960.25f992434b.avif',
  avif800: '/v/hero-orla-800.2196c26635.avif',
  mAvif: '/v/hero-orla-m800.824f0fca36.avif',
  mWebp: '/v/hero-orla-m800.db1872bd8d.webp',
  largura: 1920,
  altura: 1080,
  alt: 'Praia Grande: faixa de areia ampla, mar à direita e prédios da orla ao fundo, sob céu azul',
};
// (b) Silvio Bergamini, Wikimedia Commons, CC BY-SA 3.0 (cand2, 3840x2560): céu escuro dramático, faixa de prédios, serra e mar.
// PC: recorte 16:9 (y 360..2520); celular: recorte 2:3 (x 1300..2273, y 1100..2560: prédios no meio, entre o texto e a busca). Crédito obrigatório: HERO_CREDITO (aparece no rodapé da home).
export const HERO_FOTO_B = {
  src1920: '/v/hero-bergamini-1920.948bbdab77.webp',
  src960: '/v/hero-bergamini-960.aaa0048119.webp',
  src800: '/v/hero-bergamini-800.042df46c32.webp',
  avif1920: '/v/hero-bergamini-1920.3b5c9758f8.avif',
  avif960: '/v/hero-bergamini-960.e57ef95619.avif',
  avif800: '/v/hero-bergamini-800.44b1548c7d.avif',
  mAvif: '/v/hero-bergamini-m800.1a762f551c.avif',
  mWebp: '/v/hero-bergamini-m800.dc70f176a3.webp',
  largura: 1920,
  altura: 1080,
  alt: 'Orla de Praia Grande vista do mar: faixa de prédios diante da serra, sob nuvens escuras e um feixe de luz sobre a água',
};
export const HERO_CREDITO_B = {
  texto: 'Foto do topo: Silvio Bergamini, CC BY-SA 3.0, via Wikimedia Commons',
  urlFoto: 'https://commons.wikimedia.org/wiki/File:Praia_Grande,_litoral_paulista,_Brasil..JPG',
  urlLicenca: 'https://creativecommons.org/licenses/by-sa/3.0/deed.pt_BR',
};
// (c) 09/11/2026: imagem ILUSTRATIVA gerada com Gemini 3 Pro Image (só texto, sem foto de terceiro como modelo), pedido do Samuel.
// PC 16:9 (pc_2) e celular 2:3 (cel_2), originais em midia_laupp/hero_gemini_2026-11-09. Celular tem 800 e 1200 (iPhone 3x).
export const HERO_FOTO_C = {
  src1920: '/v/hero-gemini-1920.5c4f777af4.webp',
  src960: '/v/hero-gemini-960.5bf3eb5a36.webp',
  src800: '/v/hero-gemini-800.9373f31db5.webp',
  avif1920: '/v/hero-gemini-1920.79faba2425.avif',
  avif960: '/v/hero-gemini-960.8323c99207.avif',
  avif800: '/v/hero-gemini-800.0500d3cbde.avif',
  mAvif: '/v/hero-gemini-m800.4d0bfda655.avif',
  mWebp: '/v/hero-gemini-m800.3f137b8963.webp',
  mAvif1200: '/v/hero-gemini-m1200.ada179b3a3.avif',
  mWebp1200: '/v/hero-gemini-m1200.39e1586a3b.webp',
  largura: 1920,
  altura: 1080,
  alt: 'Orla de praia vista do alto: prédios à esquerda, avenida com palmeiras, areia larga e mar verde à direita, serra ao fundo',
};
export const HERO_CREDITO_C = { texto: 'Foto do topo: imagem ilustrativa da orla, criada com inteligência artificial', urlFoto: '', urlLicenca: '' };
// (d) 09/11/2026: FOTO DO PRÓPRIO SAMUEL (Galaxy S23 Ultra, dia de sol, orla com o morro ao fundo). Originais em
// midia_laupp/hero_samuel_2026-11-09. Recorte sem a parede e o guarda-corpo do prédio (não identifica de onde foi tirada).
export const HERO_FOTO_D = {
  src1920: '/v/hero-samuel-1920.b8e9915dc2.webp',
  src960: '/v/hero-samuel-960.2fc1b13e0b.webp',
  src800: '/v/hero-samuel-800.153a419bd2.webp',
  avif1920: '/v/hero-samuel-1920.d0f94dc40b.avif',
  avif960: '/v/hero-samuel-960.37adaa85e8.avif',
  avif800: '/v/hero-samuel-800.25db4c983e.avif',
  // celular: recorte com menos céu (olho-design 09/11); o anterior (hero-samuel-m*) fica em public/v para voltar
  mAvif: '/v/hero-samuel-b-m800.b9c83cbcd3.avif',
  mWebp: '/v/hero-samuel-b-m800.1f7020f81c.webp',
  mAvif1200: '/v/hero-samuel-b-m1200.cfa5886918.avif',
  mWebp1200: '/v/hero-samuel-b-m1200.f811701d48.webp',
  largura: 1920,
  altura: 1080,
  alt: 'Praia Grande vista do alto num dia de sol: areia larga com guarda-sóis, mar calmo e o morro ao fundo',
};
// (e) 09/11/2026 17h: 2ª FOTO DO SAMUEL (panorâmica da orla, céu grande à esquerda para título e busca). Original em
// midia_laupp/hero_samuel_2026-11-09b (1569x855; recorte 16:9 central). Celular continua com o recorte da (d).
export const HERO_FOTO_E = {
  ...HERO_FOTO_D,
  src1920: '/v/hero-samuel-e-1920.d6e56f6474.webp',
  src960: '/v/hero-samuel-e-960.3c22717714.webp',
  src800: '/v/hero-samuel-e-800.4a9e86603b.webp',
  avif1920: '/v/hero-samuel-e-1920.bdd41369b7.avif',
  avif960: '/v/hero-samuel-e-960.2765dda85e.avif',
  avif800: '/v/hero-samuel-e-800.74511e301a.avif',
  alt: 'Praia Grande vista do alto: faixa larga de areia, mar calmo em curva e o morro verde à esquerda, sob céu azul',
};
// COMO TROCAR A FOTO: mude só HERO_VERSAO ('a' = Pexels; 'b' = Bergamini; 'c' = ilustrativa Gemini; 'd' = foto do Samuel).
export type HeroVersao = 'a' | 'b' | 'c' | 'd' | 'e';
export const HERO_VERSAO: HeroVersao = 'd'; // 09/11 17h: 'e' (2ª foto do Samuel) na prévia; voltar = 'd'.
// (antes:) 'd' // 09/11: 'd' (foto do Samuel) na prévia; 'c' pronta; produção segue 'a' até o "Promove"
export const HERO_FOTO = { a: HERO_FOTO_A, b: HERO_FOTO_B, c: HERO_FOTO_C, d: HERO_FOTO_D, e: HERO_FOTO_E }[HERO_VERSAO];
export const HERO_CREDITO = { a: null, b: HERO_CREDITO_B, c: HERO_CREDITO_C, d: null, e: null }[HERO_VERSAO];
// Posição do recorte (CSS object-position) por foto: PC e celular.
export const HERO_POSICAO = { a: { pc: 'center 42%', cel: '30% 50%' }, b: { pc: 'center 62%', cel: '50% 50%' }, c: { pc: 'center 50%', cel: '50% 50%' }, d: { pc: 'center 50%', cel: '50% 50%' }, e: { pc: 'center 60%', cel: '50% 50%' } }[HERO_VERSAO];
// TÍTULO DO HERO (lote 2b): 'serif' (Lora 700) ou 'sans' (Inter 800). Vira o atributo data-hero-titulo da seção do hero.
// Para trocar a FOTO do hero: edite SÓ o objeto HERO_FOTO acima (PC 16:9 = src*/avif*; celular 2:3 = mAvif/mWebp, 800x1200).
export type HeroTituloVariante = 'serif' | 'sans';
export const HERO_TITULO_VARIANTE: HeroTituloVariante = 'serif';
// Foto anterior (mantida em public/v/ para voltar atrás se preciso): hero-praia-grande-*.
export const HERO_FOTO_ANTIGA = {
  src1920: '/v/hero-praia-grande-1920.98659d345c.webp',
  src960: '/v/hero-praia-grande-960.757a249cb6.webp',
  largura: 1920,
  altura: 880,
  alt: 'Orla vista do alto: prédios à beira-mar, faixa de areia com guarda-sóis e ondas',
};

// "Oportunidades únicas" (banner da home): códigos de imóveis NOSSOS, em ordem, com as fotos de capa mais nítidas e claras.
// Sem nenhum da lista publicado, vale o primeiro frente mar com foto, depois vista mar. Foto sem qualidade não entra aqui.
export const OPORTUNIDADES_CODIGOS: number[] = [1067, 1066, 1061]; // 06/11: 1067 = varanda com o mar (luz boa); 1058 saiu (azulejo cinza, poste, palmeira cortada). Usa a CAPA do imóvel (a lista não traz as outras fotos).

// Imagens do "Leia nossos conteúdos" por seção do blog (recortes da mesma foto livre; ver docs/FOTO_HERO_LICENCA.md).
export const IMAGEM_BLOG: Record<string, { src: string; alt: string }> = {
  'Guia do comprador': { src: '/v/blog-guia.3b1103a04f.webp', alt: 'Prédios da orla de Praia Grande vistos do alto' },
  'Financiamento e documentação': { src: '/v/blog-financiamento.9e4f62d6af.webp', alt: 'Orla de Praia Grande com prédios, calçadão e ondas' },
  Condomínio: { src: '/v/blog-condominio.dfecc23503.webp', alt: 'Edifícios residenciais na orla de Praia Grande' },
  'Praia Grande': { src: '/v/blog-praia.a2f7432f8f.webp', alt: 'Faixa de areia com guarda-sóis coloridos e ondas' },
  Turismo: { src: '/v/blog-praia.a2f7432f8f.webp', alt: 'Faixa de areia com guarda-sóis coloridos e ondas' },
};
// 09/11 (Samuel: "tem que ser imóveis reais"): cada post tem `capa` = foto real de um imóvel anunciado (frontmatter);
// IMAGEM_BLOG fica só de reserva para post novo sem capa.

// CAPAS (v5, 06/11): o Samuel reprovou capas feias (parede, poste, rua). Duas travas:
//  - CAPAS_PROIBIDAS: pedaços do id da foto que NUNCA aparecem como capa (nem no carrossel do cartão). Código -> ids.
//  - CAPA_ESCOLHIDA: índice em fotos[] (API Vitrine) da foto escolhida como capa de cada imóvel. Sem entrada = capa do ImobDeal.
export const CAPAS_PROIBIDAS: Record<number, string[]> = {
  1058: ['3f6e6ac9-7667-4d91-1d31-330e098b0900'], // parede de azulejo cinza, poste e palmeira cortada (reprovada pelo Samuel); continua dentro do carrossel? Não: sai de vez
};
// 20/12/2026 (rodada 3, ordem da imob8): capa dos primeiros imóveis da lista escolhida A OLHO (mar, varanda, fachada, lazer), por ID da foto
// (vale mesmo se a galeria mudar de ordem; o script automático não sobrescreve). Vence CAPA_ESCOLHIDA e CAPA_AUTO. Para desfazer, apague a linha.
export const CAPA_POR_ID: Record<number, string> = {
  2267: '214b6d80-4925-4301-17f0-3416e0da6400', // fachada do prédio
  2266: '2461009c-e959-49b2-2f66-842114441200', // varanda envidraçada com vista da cidade
  2265: '408c1bef-c531-47e2-398b-27d8ffcf8d00', // varanda com vista para o mar
  2264: '0bd984bb-8524-450c-64db-2e4216dd2900', // piscina e lazer do prédio
  2263: '8345de79-e041-4df4-5d7f-9dd49c320300', // varanda envidraçada com o mar
  2262: 'f0bfc222-a679-4737-5340-8ad7b8092f00', // varanda com vista para a serra
};
export const CAPA_ESCOLHIDA: Record<number, number> = {
  1058: 3, // cozinha clara e planejada (a foto da janela fica fora)
  1063: 4, // cozinha com revestimento 3D (a capa original é um corredor de condomínio sob chuva)
  // 18/12/2026 (redesign, pedido da Imob8): capa dos destaques = fachada, sala ou vista; nunca teto ou quarto vazio. Indice = posicao no carrossel do cartao.
  // 19/12 (Design): escolha automatica com CLIP passou a decidir. 2267: 2, // fachada do predio
  // 19/12 (Design): escolha automatica com CLIP passou a decidir. 2266: 2, // sala ampla
  // 19/12 (Design): escolha automatica com CLIP passou a decidir. 2261: 3, // sala mobiliada
  2260: 3, // fachada da casa
  2259: 3, // sala com vista
  2258: 2, // praia vista de cima
  2257: 2, // cozinha integrada
};

// ASSINATURA NEON do hero (configurável): cor 'dourado' | 'gelo' | 'azul'; modo 'loop' (repete) | 'uma' (1 vez por visita) | 'desligada'.
export const NEON: { cor: 'dourado' | 'gelo' | 'azul'; modo: 'loop' | 'uma' | 'desligada' } = { cor: 'dourado', modo: 'desligada' };

// HERO DA HOME (decisão pendente do Samuel, ver docs/LAB_MAPA.md). HERO_ESCOLHA: 'praia' (foto aérea nítida do v4, padrão da v5)
// ou as 3 candidatas do lab1: 'a' | 'b' | 'c' (b e c são Wikimedia CC BY-SA e exigem crédito; a é Unsplash). HERO_TITULO: 1 | 2 | 3.
export type HeroEscolha = 'praia' | 'a' | 'b' | 'c';
export const HERO_ESCOLHA: HeroEscolha = 'praia';
// SEO (06/11, plano item 7, OK do Samuel): o H1 da home leva a palavra-chave ("apartamento" + "frente/vista mar" + "Praia Grande"; a carteira tem 1 frente mar e 5 vista mar, por isso "frente e vista"),
// do título da Casa Paris (uma linha). O slogan antigo continua na lista (1–3) para voltar se o Samuel preferir.
// 07/11 (Samuel): título em UMA linha no celular → frase curta "Imóveis em Praia Grande" (5); a 4 ficava com ~15 px.
export const HERO_TITULO: 1 | 2 | 3 | 4 | 5 = 5;
export const HERO_TITULOS = ['Seu lugar perto do mar começa aqui', 'A praia que você procura, sem rodeio', 'Encontre seu apartamento na praia', 'Apartamentos frente e vista mar em Praia Grande', 'Imóveis em Praia Grande'] as const;

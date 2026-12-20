// Dados estruturados (schema.org) e textos de SEO. Nunca levam rua, número, CEP nem coordenada.
import { slugBairro } from './bairros';
import type { ImovelDetalhe } from './modelo';
import { MARCA, SAME_AS } from './config';
import { imagemLargura } from './apoio';
import { noBairro } from './formatar';

export const ORIGEM_CANONICA = 'https://laupp.com.br';
/** Imagem de compartilhamento FIXA da marca (B6): 1200×630, não muda sozinha com o estoque. */
export const OG_MARCA = `${ORIGEM_CANONICA}/img/og-laupp-v2-1200x630.jpg`;
/** Foto real do corretor (E-E-A-T, B9). */
export const FOTO_SAMUEL = `${ORIGEM_CANONICA}/img/samuel-laupp-corretor-480.jpg`;

/** JSON seguro para <script type="application/ld+json"> (impede fechar a tag). */
export function jsonLd(dados: unknown): string {
  return JSON.stringify(dados).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export function cortar(texto: string, max: number): string {
  if (texto.length <= max) return texto;
  const corte = texto.slice(0, max - 1);
  return `${corte.slice(0, Math.max(corte.lastIndexOf(' '), max - 20)).replace(/[,.;:\s]+$/, '')}…`;
}

/**
 * RealEstateAgent com o NAP IDÊNTICO ao Perfil da Empresa no Google (nome, telefone, área atendida, horário).
 * Sem endereço físico: o Perfil é "sem local físico, atendimento no local do cliente".
 * Sem aggregateRating: as 75 avaliações são do Google, não coletadas no site; marcar nota de terceiros como
 * avaliação própria (LocalBusiness/Organization) é "self-serving" pelas regras do Google e não gera estrela.
 */
export function schemaImobiliaria(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    '@id': `${ORIGEM_CANONICA}/#imobiliaria`,
    name: MARCA.nome,
    alternateName: 'Samuel Laupp Imóveis',
    url: `${ORIGEM_CANONICA}/`,
    description: 'Corretor de imóveis em Praia Grande/SP: apartamentos frente e vista mar, financiamento e FGTS. Atendimento direto com o corretor Samuel Laupp.',
    telephone: MARCA.telefone,
    contactPoint: [MARCA.telefone, MARCA.telefone2].map((t) => ({ '@type': 'ContactPoint', telephone: t, contactType: 'customer service', areaServed: 'BR', availableLanguage: 'pt-BR' })),
    logo: `${ORIGEM_CANONICA}/icon-512.png`,
    image: `${ORIGEM_CANONICA}/img/logo-navy.png`,
    priceRange: 'R$ 250 mil a R$ 3 mi',
    foundingDate: String(MARCA.desde),
    areaServed: { '@type': 'City', name: 'Praia Grande', containedInPlace: { '@type': 'State', name: 'São Paulo' } },
    address: { '@type': 'PostalAddress', addressLocality: MARCA.cidade, addressRegion: MARCA.uf, addressCountry: 'BR' },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '08:00',
        closes: '17:00',
      },
    ],
    identifier: { '@type': 'PropertyValue', name: 'CRECI-SP', value: MARCA.creci },
    knowsLanguage: ['pt-BR', 'en', 'es'],
    founder: { '@id': `${ORIGEM_CANONICA}/sobre#samuel` },
    employee: { '@id': `${ORIGEM_CANONICA}/sobre#samuel` },
    sameAs: SAME_AS,
  };
}

export function schemaPessoa(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${ORIGEM_CANONICA}/sobre#samuel`,
    name: MARCA.corretor,
    jobTitle: 'Corretor de imóveis',
    url: `${ORIGEM_CANONICA}/sobre`,
    image: FOTO_SAMUEL,
    worksFor: { '@id': `${ORIGEM_CANONICA}/#imobiliaria` },
    hasCredential: {
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: 'Registro profissional',
      name: `CRECI-SP ${MARCA.creci}`,
      recognizedBy: { '@type': 'Organization', name: 'Conselho Regional de Corretores de Imóveis do Estado de São Paulo (CRECI-SP)' },
    },
    alumniOf: { '@type': 'EducationalOrganization', name: 'Graduação em Administração' },
    knowsAbout: ['Imóveis em Praia Grande', 'Apartamentos frente mar', 'Financiamento imobiliário', 'FGTS na compra de imóvel'],
    sameAs: SAME_AS,
  };
}

export function schemaFaq(perguntas: { p: string; r: string }[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: perguntas.map((q) => ({ '@type': 'Question', name: q.p, acceptedAnswer: { '@type': 'Answer', text: q.r } })),
  };
}

export function schemaLista(itens: { nome: string; url: string }[], nome: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: nome,
    numberOfItems: itens.length,
    itemListElement: itens.map((it, n) => ({ '@type': 'ListItem', position: n + 1, url: it.url, name: it.nome })),
  };
}

/** CollectionPage (listagens e coleções): a lista de itens vai embutida em mainEntity; isPartOf aponta para o WebSite. */
export function schemaColecao(itens: { nome: string; url: string }[], nome: string, caminho: string, descricao: string): Record<string, unknown> {
  const { '@context': _ctx, ...lista } = schemaLista(itens, nome);
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url: `${ORIGEM_CANONICA}${caminho}`,
    name: nome,
    description: descricao,
    inLanguage: 'pt-BR',
    isPartOf: { '@id': `${ORIGEM_CANONICA}/#site` },
    mainEntity: lista,
  };
}

export function schemaSite(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${ORIGEM_CANONICA}/#site`,
    publisher: { '@id': `${ORIGEM_CANONICA}/#imobiliaria` },
    name: MARCA.nome,
    url: `${ORIGEM_CANONICA}/`,
    inLanguage: 'pt-BR',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${ORIGEM_CANONICA}/imoveis?q={termo}`,
      'query-input': 'required name=termo',
    },
  };
}

const TIPO_SCHEMA: Record<string, string> = {
  APARTMENT: 'Apartment',
  KITNET: 'Apartment',
  STUDIO: 'Apartment',
  PENTHOUSE: 'Apartment',
  FLAT: 'Apartment',
  HOUSE: 'SingleFamilyResidence',
  CONDOMINIUM_HOUSE: 'SingleFamilyResidence',
  TOWNHOUSE: 'SingleFamilyResidence',
};

function comodidades(i: ImovelDetalhe): string[] {
  const extras = [i.frenteMar ? 'Frente mar' : i.vistaMar ? 'Vista mar' : '', i.mobiliado ? 'Mobiliado' : '', i.aceitaPet ? 'Aceita animais' : ''];
  const daApi = i.caracteristicas.filter((c) => !/^\d+\s/.test(c)).map((c) => c.charAt(0).toUpperCase() + c.slice(1));
  return [...new Set([...extras, ...daApi].filter(Boolean))].slice(0, 12);
}

export function schemaImovel(i: ImovelDetalhe, url: string): Record<string, unknown> {
  const fotos = i.fotos.slice(0, 6).map((f) => imagemLargura(f, 1200));
  const oferta: Record<string, unknown> = {
    '@type': 'Offer',
    priceCurrency: 'BRL',
    availability: 'https://schema.org/InStock',
    businessFunction: i.venda ? 'http://purl.org/goodrelations/v1#Sell' : 'http://purl.org/goodrelations/v1#LeaseOut',
    url,
    seller: { '@id': `${ORIGEM_CANONICA}/#imobiliaria` },
    // A6: corretor responsável (nome e CRECI vêm do contrato; nunca contato pessoal nem endereço).
    ...(i.corretor?.nome ? { offeredBy: { '@type': 'Person', name: i.corretor.nome, ...(i.corretor.creci ? { identifier: { '@type': 'PropertyValue', name: 'CRECI', value: i.corretor.creci } } : {}) } } : {}),
  };
  // Sem `price` quando o preço é sob consulta.
  const preco = i.venda ? i.preco : i.precoAluguel;
  if (!i.sobConsulta && typeof preco === 'number') {
    oferta.price = preco;
    oferta.priceSpecification = { '@type': 'UnitPriceSpecification', price: preco, priceCurrency: 'BRL', ...(i.venda ? {} : { unitCode: 'MON' }) };
  }
  const acomodacao: Record<string, unknown> = {
    '@type': TIPO_SCHEMA[i.categoria] ?? 'Accommodation',
    name: i.titulo,
    ...(i.quartos !== undefined ? { numberOfBedrooms: i.quartos, numberOfRooms: i.quartos } : {}),
    ...(i.banheiros !== undefined ? { numberOfBathroomsTotal: i.banheiros } : {}),
    ...(i.areaPrivativa ? { floorSize: { '@type': 'QuantitativeValue', value: i.areaPrivativa, unitCode: 'MTK' } } : {}),
    ...(i.aceitaPet ? { petsAllowed: true } : {}),
    // P13: "tem" do imóvel como LocationFeatureSpecification (Bing/IAs leem; nada de endereço aqui).
    ...(comodidades(i).length ? { amenityFeature: comodidades(i).map((n) => ({ '@type': 'LocationFeatureSpecification', name: n, value: true })) } : {}),
    address: {
      '@type': 'PostalAddress',
      addressLocality: i.cidade ?? MARCA.cidade,
      addressRegion: i.uf ?? MARCA.uf,
      addressCountry: 'BR',
    },
    ...(i.bairro ? { containedInPlace: { '@type': 'Place', '@id': `${ORIGEM_CANONICA}/bairro/${slugBairro(i.bairro)}#bairro`, name: `${i.bairro}, ${i.cidade ?? MARCA.cidade}` } } : {}),
    '@id': `${url}#imovel`,
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    '@id': `${url}#anuncio`,
    provider: { '@id': `${ORIGEM_CANONICA}/#imobiliaria` },
    author: { '@id': `${ORIGEM_CANONICA}/sobre#samuel` },
    ...(i.atualizadoEm ? { dateModified: i.atualizadoEm } : {}),
    name: i.titulo,
    url,
    description: cortar(i.descricao[0] ?? i.titulo, 300),
    ...(i.criadoEm ? { datePosted: i.criadoEm } : {}),
    ...(fotos.length ? { image: fotos } : {}),
    identifier: { '@type': 'PropertyValue', name: 'Código', value: String(i.codigo) },
    offers: oferta,
    about: acomodacao,
  };
}

export function schemaTrilha(itens: { nome: string; url: string }[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: itens.map((it, n) => ({ '@type': 'ListItem', position: n + 1, name: it.nome, item: it.url })),
  };
}

/**
 * Título SEO do imóvel com até 60 caracteres, SEMPRE terminando em "{bairro}, Praia Grande" antes da marca
 * (auditoria 06/11): corta mobiliado → mar → quartos antes de cortar a cidade; marca só se couber.
 */
export function tituloImovel(i: Pick<ImovelDetalhe, 'categoriaRotulo' | 'quartos' | 'frenteMar' | 'vistaMar' | 'mobiliado' | 'bairro' | 'cidade' | 'codigo'>): string {
  const q = i.quartos ? `${i.quartos} ${i.quartos === 1 ? 'quarto' : 'quartos'}` : '';
  const mar = i.frenteMar ? 'frente mar' : i.vistaMar ? 'vista mar' : '';
  const cidade = i.cidade ?? 'Praia Grande';
  const lugar = i.bairro ? `${noBairro(i.bairro)}, ${cidade}` : `em ${cidade}`;
  const corpos = [
    [i.categoriaRotulo, q, mar, i.mobiliado ? 'mobiliado' : ''],
    [i.categoriaRotulo, q, mar],
    [i.categoriaRotulo, mar || q],
    [i.categoriaRotulo],
  ].map((p) => `${p.filter(Boolean).join(' ')} ${lugar}`);
  // Informação do imóvel vale mais que a marca: encurta a marca antes de tirar quartos/vista.
  for (const corpo of corpos) {
    const marca = [' | Samuel Laupp', ' | Laupp', ''].find((m) => `${corpo}${m}`.length <= 60);
    if (marca === undefined) continue;
    const t = `${corpo}${marca}`;
    return t.length < 50 && `${corpo} · Cód. ${i.codigo}${marca}`.length <= 60 ? `${corpo} · Cód. ${i.codigo}${marca}` : t;
  }
  return cortar(corpos[corpos.length - 1], 60);
}

type CamposTitulo = Pick<ImovelDetalhe, 'categoriaRotulo' | 'quartos' | 'frenteMar' | 'vistaMar' | 'mobiliado' | 'bairro' | 'cidade' | 'codigo'> & { areaPrivativa?: number };

/**
 * Título sem repetir o de outro imóvel publicado (SEOnaut acusou 1064 e 1068 iguais, 06/11). Só muda quando há colisão:
 * 1º acrescenta a área privativa (se ela também não colidir), 2º o código, sempre em até 60 caracteres.
 */
export function tituloImovelUnico(i: CamposTitulo, outros: CamposTitulo[]): string {
  const base = tituloImovel(i);
  const rivais = outros.filter((o) => o.codigo !== i.codigo && tituloImovel(o) === base);
  if (rivais.length === 0) return base;
  const q = i.quartos ? `${i.quartos} ${i.quartos === 1 ? 'quarto' : 'quartos'}` : '';
  const cidade = i.cidade ?? 'Praia Grande';
  const no = i.bairro ? noBairro(i.bairro) : `em ${cidade}`;
  const m2 = i.areaPrivativa ? Math.round(i.areaPrivativa) : undefined;
  const m2Unica = m2 !== undefined && !rivais.some((o) => o.areaPrivativa !== undefined && Math.round(o.areaPrivativa) === m2);
  const candidatos = [
    ...(m2Unica ? [`${[i.categoriaRotulo, q, `${m2} m²`].filter(Boolean).join(' ')} ${no}${i.bairro ? `, ${cidade}` : ''}`, `${[i.categoriaRotulo, q, `${m2} m²`].filter(Boolean).join(' ')} ${no}`] : []),
    `${[i.categoriaRotulo, q].filter(Boolean).join(' ')} ${no} · Cód. ${i.codigo}`,
    `${i.categoriaRotulo} ${no} · Cód. ${i.codigo}`,
  ];
  return candidatos.find((t) => t.length <= 60) ?? cortar(`${i.categoriaRotulo} · Cód. ${i.codigo}`, 60);
}

/** Acrescenta a marca ao título buscando 50–60 caracteres (checklist SEO, item 1). */
export function tituloComMarca(t: string): string {
  // "fotos e preços" só faz sentido em página de lista de imóveis (não em post, prédio ou página institucional).
  const lista = /^(\d+ )?(imóveis|apartamentos|kitnets|casas|coberturas)(?![a-z])/i.test(t);
  const candidatos = [`${t} | Samuel Laupp Imóveis`, ...(lista ? [`${t}: fotos e preços | Samuel Laupp`] : []), `${t} | Samuel Laupp`, `${t} | Laupp Imóveis`, `${t} | Laupp`, t];
  const cabe = candidatos.find((c) => c.length >= 50 && c.length <= 60) ?? candidatos.find((c) => c.length <= 60);
  if (cabe) return cabe;
  // Release 1 (27/11/2026): título longo nunca termina em "…" (aparecia assim na aba e no Google).
  // 1º tenta a parte antes dos dois-pontos (a frase principal); senão corta na última palavra inteira.
  const antes = t.split(/:\s/)[0];
  if (antes !== t && antes.length >= 20) return tituloComMarca(antes);
  return cortarNaPalavra(t, 60);
}

/** Corta em palavra inteira (sem reticência), tirando pontuação e palavra solta no fim ("das", "em", "e"...). */
export function cortarNaPalavra(texto: string, max: number): string {
  if (texto.length <= max) return texto;
  let r = texto.slice(0, max + 1);
  r = r.slice(0, r.lastIndexOf(' ') > 0 ? r.lastIndexOf(' ') : max);
  const solta = /[\s,.;:–-]+(de|da|das|do|dos|e|a|o|as|os|em|no|na|nos|nas|com|para|por|à|ao)?$/i;
  while (solta.test(r) && r.replace(solta, '') !== r) r = r.replace(solta, '');
  return r.replace(/[,.;:\s–-]+$/, '');
}

/** Primeira descrição entre 140 e 160 caracteres; senão a primeira até 160; senão corta (último recurso). */
export function escolherDescricao(candidatas: string[]): string {
  const escolhida = candidatas.find((d) => d.length >= 140 && d.length <= 160) ?? candidatas.find((d) => d.length <= 160);
  return escolhida ? completarDescricao(escolhida) : cortar(candidatas[0] ?? '', 160);
}

/** Descrição curta (< 140) ganha uma frase inteira de fechamento, se couber em 160 (nunca corta no meio). */
export function completarDescricao(d: string): string {
  if (d.length >= 140) return d;
  const fechos = [' Atendimento direto pelo WhatsApp, todos os dias.', ' Atendimento direto pelo WhatsApp.', ' Fale direto com o corretor.', ' Fale no WhatsApp.', ' Visita agendada.'];
  return fechos.map((f) => `${d}${f}`).find((x) => x.length >= 140 && x.length <= 160) ?? fechos.map((f) => `${d}${f}`).find((x) => x.length <= 160) ?? d;
}

/** Prédio (P1): ApartmentComplex SEM rua/número/CEP/coordenada — só bairro e cidade. */
export function schemaPredio(p: { nome: string; url: string; descricao: string; bairro: string }): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ApartmentComplex',
    '@id': `${p.url}#predio`,
    name: p.nome,
    url: p.url,
    description: p.descricao,
    address: { '@type': 'PostalAddress', addressLocality: MARCA.cidade, addressRegion: MARCA.uf, addressCountry: 'BR' },
    containedInPlace: { '@type': 'Place', '@id': `${ORIGEM_CANONICA}/bairro/${slugBairro(p.bairro)}#bairro`, name: `${p.bairro}, ${MARCA.cidade}` },
  };
}

/** Bairro como Place (com @id ligado aos imóveis e prédios), dados citáveis: quantos imóveis e preço médio do m² (só com 2+ vendas com área). */
export function schemaBairro(b: { nome: string; slug: string; total: number; m2Medio?: number; distanciaOrlaM?: number }): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Place',
    '@id': `${ORIGEM_CANONICA}/bairro/${b.slug}#bairro`,
    name: `${b.nome}, ${MARCA.cidade}`,
    url: `${ORIGEM_CANONICA}/bairro/${b.slug}`,
    containedInPlace: { '@type': 'City', name: MARCA.cidade, containedInPlace: { '@type': 'State', name: 'São Paulo' } },
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'Imóveis publicados', value: b.total },
      ...(b.m2Medio ? [{ '@type': 'PropertyValue', name: 'Preço médio do m² (anúncios à venda)', value: b.m2Medio, unitText: 'BRL/m²' }] : []),
      // SEO local 09/11: distância em linha reta do centro aproximado do bairro até a orla (OpenStreetMap).
      ...(typeof b.distanciaOrlaM === 'number' ? [{ '@type': 'PropertyValue', name: 'Distância do centro do bairro até a orla (linha reta)', value: b.distanciaOrlaM, unitCode: 'MTR' }] : []),
    ],
  };
}

/** Post do blog (P2): BlogPosting com autor = Person de /sobre (E-E-A-T). */
export function schemaArtigo(a: { titulo: string; descricao: string; url: string; publicado: Date; atualizado: Date; secao: string; imagem?: string; tags?: string[]; palavras?: number; minutos?: number }): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: a.titulo,
    description: a.descricao,
    url: a.url,
    mainEntityOfPage: a.url,
    inLanguage: 'pt-BR',
    articleSection: a.secao,
    datePublished: a.publicado.toISOString().slice(0, 10),
    dateModified: a.atualizado.toISOString().slice(0, 10),
    '@id': `${a.url}#artigo`,
    image: a.imagem ?? OG_MARCA,
    ...(a.tags?.length ? { keywords: a.tags.join(', ') } : {}),
    ...(a.palavras ? { wordCount: a.palavras } : {}),
    ...(a.minutos ? { timeRequired: `PT${a.minutos}M` } : {}),
    isPartOf: { '@id': `${ORIGEM_CANONICA}/#site` },
    author: { '@type': 'Person', '@id': `${ORIGEM_CANONICA}/sobre#samuel`, name: MARCA.corretor, url: `${ORIGEM_CANONICA}/sobre`, jobTitle: 'Corretor de imóveis', identifier: `CRECI-SP ${MARCA.creci}` },
    publisher: { '@id': `${ORIGEM_CANONICA}/#imobiliaria` },
  };
}

/**
 * Description do imóvel montada por CAMPOS (B11): nunca corta frase no meio. Junta pedaços inteiros enquanto couber
 * em 160 caracteres e para no último que cabe (o resultado fica entre ~120 e 160).
 */
export function descricaoImovel(i: Pick<ImovelDetalhe, 'categoriaRotulo' | 'quartos' | 'suites' | 'vagas' | 'areaPrivativa' | 'frenteMar' | 'vistaMar' | 'mobiliado' | 'bairro' | 'cidade' | 'codigo' | 'venda'>, preco: string): string {
  const q = i.quartos ? `${i.quartos} ${i.quartos === 1 ? 'quarto' : 'quartos'}` : '';
  const area = i.areaPrivativa ? `${String(Math.round(i.areaPrivativa))} m²` : '';
  const lugar = i.bairro ? `${noBairro(i.bairro)}, ${i.cidade ?? MARCA.cidade}` : `em ${i.cidade ?? MARCA.cidade}`;
  const mar = i.frenteMar ? 'frente mar' : i.vistaMar ? 'vista mar' : '';
  const base = `${[i.categoriaRotulo, mar, q && `com ${q}`].filter(Boolean).join(' ')} ${lugar}`;
  const frase = `${base}, ${i.venda ? 'à venda por' : 'para alugar por'} ${preco}.`.replace('por Preço sob consulta', 'com preço sob consulta');
  const ficha = [area, i.suites ? `${i.suites} ${i.suites === 1 ? 'suíte' : 'suítes'}` : '', i.vagas ? `${i.vagas} ${i.vagas === 1 ? 'vaga' : 'vagas'}` : '', i.mobiliado ? 'mobiliado' : '']
    .filter(Boolean)
    .join(', ')
    .replace(/^./, (c) => c.toUpperCase());
  const fechos = ['Fotos reais e visita com o corretor Samuel Laupp.', 'Visita com o corretor Samuel Laupp.', `Cód. ${i.codigo}.`, ''];
  const opcoes: string[] = [];
  for (const fecho of fechos) {
    opcoes.push([frase, ficha && `${ficha}.`, fecho].filter(Boolean).join(' '));
    opcoes.push([frase, fecho].filter(Boolean).join(' '));
  }
  // Prefere 140–160; senão a mais longa que caiba; nunca corta frase no meio.
  const melhor = opcoes.find((o) => o.length >= 140 && o.length <= 160) ?? opcoes.filter((o) => o.length <= 160).sort((a, b) => b.length - a.length)[0];
  return melhor ? completarDescricao(melhor) : cortar(frase, 160);
}

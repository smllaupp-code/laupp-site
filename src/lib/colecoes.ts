// Páginas de intenção (indexáveis, URL limpa) que substituem os filtros com noindex (?mar=frente etc.).
// Cada uma tem title (50–60), description (140–160), H1 e texto próprios. Destino de parte dos 301 do Tecimob.
import type { Filtros } from './filtros';
import type { ImovelCard } from './modelo';
import { aplicarFiltros, lerFiltros } from './filtros';
import { CATALOGO_CARACS } from './vitrine';

export interface Colecao {
  slug: string;
  filtro: Partial<Filtros>;
  h1: string;
  titulo: string;
  descricao: string;
  texto: string;
  /** Mínimo de imóveis para a página ser indexável e entrar no sitemap (padrão 1). As geradas pedem 2: página fina não indexa. */
  minimo?: number;
  /** Grupo do sitemap (Arthur separa quartos, preços e características). */
  grupo?: 'tipos' | 'quartos' | 'precos' | 'caracteristicas';
}

const FIXAS: Colecao[] = [
  {
    slug: 'frente-mar',
    filtro: { mar: 'frente' },
    h1: 'Imóveis frente mar em Praia Grande',
    titulo: 'Apartamentos frente mar em Praia Grande | Samuel Laupp',
    descricao: 'Apartamentos frente mar em Praia Grande/SP com fotos reais, preço e ficha completa. Atendimento direto com o corretor Samuel Laupp pelo WhatsApp.',
    texto: 'Imóveis com a fachada voltada para a praia, sem prédio na frente. São os mais procurados da cidade e os que mais valorizam.',
  },
  {
    slug: 'vista-mar',
    filtro: { mar: 'vista' },
    h1: 'Imóveis com vista mar em Praia Grande',
    titulo: 'Apartamentos com vista mar em Praia Grande | Samuel Laupp',
    descricao: 'Apartamentos com vista para o mar em Praia Grande/SP, frente mar incluídos, com fotos reais, preço e ficha. Atendimento direto com o corretor Samuel Laupp.',
    texto: 'Imóveis de onde se vê o mar: frente mar, vista lateral ou vista entre prédios. A ficha de cada um diz qual é a vista.',
  },
  {
    slug: 'apartamento',
    filtro: { tipo: 'apartamento' },
    h1: 'Apartamentos à venda e para alugar em Praia Grande',
    titulo: 'Apartamentos em Praia Grande: fotos e preços | Samuel Laupp',
    descricao: 'Apartamentos em Praia Grande/SP perto da praia, frente e vista mar, de 1 a 4 quartos, com fotos reais e preço. Fale direto com o corretor Samuel Laupp.',
    texto: 'Apartamentos conferidos pelo corretor, com fotos reais, condomínio e IPTU informados e o bairro de cada um.',
  },
  {
    slug: 'kitnet',
    filtro: { tipo: 'kitnet' },
    h1: 'Kitnets em Praia Grande',
    titulo: 'Kitnets em Praia Grande perto da praia | Samuel Laupp',
    descricao: 'Kitnets em Praia Grande/SP perto da praia, boas para temporada e renda, com fotos reais, preço e condomínio. Atendimento direto com o corretor Samuel Laupp.',
    texto: 'Kitnets e studios perto da praia, a porta de entrada para ter um imóvel no litoral ou investir em aluguel de temporada.',
  },
  {
    slug: '1-quarto',
    filtro: { quartos: 1 },
    h1: 'Apartamentos de 1 quarto ou mais em Praia Grande',
    titulo: 'Apartamentos de 1 quarto em Praia Grande | Samuel Laupp',
    descricao: 'Apartamentos de 1 quarto ou mais em Praia Grande/SP, perto da praia, com fotos reais, preço, condomínio e IPTU. Fale direto com o corretor Samuel Laupp.',
    texto: 'A partir de 1 quarto: bom para casal, para temporada ou para quem quer o primeiro imóvel na praia.',
  },
  {
    slug: '2-quartos',
    filtro: { quartos: 2 },
    h1: 'Apartamentos de 2 quartos ou mais em Praia Grande',
    titulo: 'Apartamentos de 2 quartos em Praia Grande | Samuel Laupp',
    descricao: 'Apartamentos de 2 quartos ou mais em Praia Grande/SP, frente e vista mar, com fotos reais, preço, condomínio e IPTU. Atendimento do corretor Samuel Laupp.',
    texto: 'A partir de 2 quartos: o tamanho mais procurado por famílias que querem morar ou passar a temporada na praia.',
  },
  {
    slug: '3-quartos',
    filtro: { quartos: 3 },
    h1: 'Apartamentos de 3 quartos ou mais em Praia Grande',
    titulo: 'Apartamentos de 3 quartos em Praia Grande | Samuel Laupp',
    descricao: 'Apartamentos de 3 quartos ou mais em Praia Grande/SP, amplos e perto da praia, com fotos reais, preço, condomínio e IPTU. Fale com o corretor Samuel Laupp.',
    texto: 'A partir de 3 quartos: apartamentos amplos para famílias grandes, em geral com suíte e mais de uma vaga.',
  },
  {
    slug: 'ate-400-mil',
    filtro: { max: 400000, negocio: 'comprar' },
    h1: 'Imóveis até R$ 400 mil em Praia Grande',
    titulo: 'Apartamentos até R$ 400 mil em Praia Grande | Samuel Laupp',
    descricao: 'Apartamentos e kitnets à venda até R$ 400 mil em Praia Grande/SP, perto da praia, com fotos reais e preço. Ajuda com financiamento e FGTS. Samuel Laupp.',
    texto: 'Imóveis à venda até R$ 400 mil. Muitos aceitam financiamento e uso do FGTS: o corretor ajuda a simular.',
  },
  {
    slug: '400-a-600-mil',
    filtro: { min: 400000, max: 600000, negocio: 'comprar' },
    h1: 'Imóveis de R$ 400 mil a R$ 600 mil em Praia Grande',
    titulo: 'Apartamentos de R$ 400 a 600 mil em Praia Grande | Laupp',
    descricao: 'Apartamentos à venda de R$ 400 mil a R$ 600 mil em Praia Grande/SP, perto da praia, frente e vista mar, com fotos reais e preço. Corretor Samuel Laupp.',
    texto: 'Imóveis à venda entre R$ 400 mil e R$ 600 mil, a faixa com mais opções perto da praia e em prédios com lazer.',
  },
  {
    slug: 'aluguel',
    filtro: { negocio: 'alugar' },
    h1: 'Imóveis para alugar em Praia Grande',
    titulo: 'Apartamentos para alugar em Praia Grande | Samuel Laupp',
    descricao: 'Apartamentos para alugar em Praia Grande/SP perto da praia, com fotos reais, valor do aluguel, condomínio e IPTU. Atendimento direto do corretor Samuel Laupp.',
    texto: 'Imóveis para locação anual. O valor do aluguel, o condomínio e o IPTU aparecem em cada ficha.',
  },
];

// Coleções por característica (v5): uma página por característica que existe na API Vitrine (piscina, varanda gourmet,
// mobiliado, lazer completo...). Texto sem inventar: só o que a característica significa e o que aparece na ficha.
const JA_TEM = new Set(['frente-mar', 'vista-mar']);
const ROTULO_MINUSCULO = (r: string): string => r.charAt(0).toLowerCase() + r.slice(1);
// Auditoria 09/11 (item R): frases naturais ("Imóveis mobiliados", não "Imóveis com mobiliado"); o resto segue "Imóveis com X".
const FRASE_COLECAO: Record<string, string> = {
  mobiliado: 'Imóveis mobiliados',
  'semi-mobiliado': 'Imóveis semimobiliados',
  decorado: 'Imóveis decorados',
  'quadra-mar': 'Imóveis na quadra do mar',
  'na-planta': 'Imóveis na planta',
  pet: 'Imóveis que aceitam animais',
  parcelamento: 'Imóveis com parcelamento direto',
  suite: 'Imóveis com suíte',
};
const fraseColecao = (chave: string, rotulo: string): string => FRASE_COLECAO[chave] ?? `Imóveis com ${ROTULO_MINUSCULO(rotulo).replace(/^com\s+/, '')}`;
const GERADAS: Colecao[] = [
  ...CATALOGO_CARACS.filter((c) => !JA_TEM.has(c.chave) && !c.chave.startsWith('aceita-') && !['predio-novo'].includes(c.chave)).map((c) => ({
    slug: c.chave,
    filtro: { caract: c.chave } as Partial<Filtros>,
    h1: `${fraseColecao(c.chave, c.rotulo)} em Praia Grande`,
    titulo: `${fraseColecao(c.chave, c.rotulo)} em Praia Grande | Samuel Laupp`,
    descricao: `${fraseColecao(c.chave, c.rotulo)} em Praia Grande/SP, com fotos reais, preço, condomínio e IPTU. Atendimento direto com o corretor Samuel Laupp pelo WhatsApp.`,
    texto: `Imóveis conferidos pelo corretor em que a característica "${ROTULO_MINUSCULO(c.rotulo)}" consta na ficha. Fotos reais, preço, condomínio e IPTU em cada anúncio.`,
    minimo: 2,
    grupo: 'caracteristicas' as const,
  })),
  { slug: 'aceita-permuta', filtro: { caract: 'permuta' }, h1: 'Imóveis que aceitam permuta em Praia Grande', titulo: 'Imóveis que aceitam permuta em Praia Grande | Laupp', descricao: 'Imóveis em Praia Grande/SP que aceitam permuta como parte do pagamento, com fotos reais e preço. Atendimento direto com o corretor Samuel Laupp pelo WhatsApp.', texto: 'Imóveis cujo proprietário aceita avaliar permuta. As condições são combinadas com o corretor.', minimo: 2, grupo: 'caracteristicas' },
  { slug: 'aceita-financiamento', filtro: { caract: 'financiamento' }, h1: 'Imóveis que aceitam financiamento em Praia Grande', titulo: 'Imóveis que aceitam financiamento em Praia Grande | Laupp', descricao: 'Imóveis em Praia Grande/SP que aceitam financiamento bancário, com fotos reais, preço, condomínio e IPTU. Atendimento direto do corretor Samuel Laupp.', texto: 'Imóveis que aceitam financiamento bancário. O corretor ajuda com simulação, documentos e uso do FGTS.', minimo: 2, grupo: 'caracteristicas' },
];

const GRUPO_FIXAS: Record<string, Colecao['grupo']> = {
  'frente-mar': 'caracteristicas', 'vista-mar': 'caracteristicas', apartamento: 'tipos', kitnet: 'tipos', aluguel: 'tipos',
  '1-quarto': 'quartos', '2-quartos': 'quartos', '3-quartos': 'quartos', 'ate-400-mil': 'precos', '400-a-600-mil': 'precos',
};
export const COLECOES: Colecao[] = [...FIXAS.map((c) => ({ ...c, grupo: GRUPO_FIXAS[c.slug] ?? 'tipos' })), ...GERADAS];

// Auditoria 09/11 (item P): coleção com o MESMO conjunto de imóveis de outra (ou do /imoveis inteiro) aponta o canonical
// para a mais ampla/preferida e sai do sitemap. Regra automática: o estoque muda e a escolha acompanha.
const PRIO_GRUPO = ['tipos', 'quartos', 'precos', 'caracteristicas'];
const PREFERIDAS = new Set(['frente-mar', 'vista-mar', 'piscina', 'varanda-gourmet', 'mobiliado', 'aceita-permuta', 'aceita-financiamento', 'lazer-completo']);
/**
 * Coleção cujo conjunto de imóveis é igual ao da página-raiz (`raiz`) ou ao de outra coleção → caminho canônico da
 * preferida. `prefixo` monta o caminho das coleções (ex.: "/imoveis" ou "/bairro/boqueirao"). undefined = é única.
 */
function canonicaEntre(c: Colecao, imoveis: ImovelCard[], raiz: string, prefixo: string): string | undefined {
  const vazio = lerFiltros(new URLSearchParams());
  const ids = (x: Partial<Filtros>): string => aplicarFiltros(imoveis, { ...vazio, ...x }).map((i) => i.id).sort().join(',');
  const meu = ids(c.filtro);
  if (!meu) return undefined;
  if (meu === ids({})) return raiz;
  const iguais = COLECOES.filter((o) => o.slug !== c.slug && ids(o.filtro) === meu);
  if (iguais.length === 0) return undefined;
  const peso = (x: Colecao): number => PRIO_GRUPO.indexOf(x.grupo ?? 'tipos') * 10 + (PREFERIDAS.has(x.slug) ? 0 : 5);
  const vencedora = [c, ...iguais].sort((a, b) => peso(a) - peso(b) || a.slug.localeCompare(b.slug))[0];
  return vencedora.slug === c.slug ? undefined : `${prefixo}/${vencedora.slug}`;
}

export function canonicaDaColecao(c: Colecao, imoveis: ImovelCard[]): string | undefined {
  return canonicaEntre(c, imoveis, '/imoveis', '/imoveis');
}

/**
 * SEO local 09/11 (Parte 3, item 3): o mesmo vale DENTRO do bairro. Ex.: bairro só com apartamentos → /bairro/x/apartamento
 * repete /bairro/x; canonical para a página do bairro e fora do sitemap. `doBairro` = só os imóveis do bairro.
 */
export function canonicaNoBairro(c: Colecao, doBairro: ImovelCard[], slugBairro: string): string | undefined {
  return canonicaEntre(c, doBairro, `/bairro/${slugBairro}`, `/bairro/${slugBairro}`);
}

export function colecaoPorSlug(slug: string): Colecao | undefined {
  return COLECOES.find((c) => c.slug === slug);
}

/** Bairro × coleção (P12): coleções que têm pelo menos `minimo` imóveis dentro da lista do bairro. */
/** Mínimo para bairro × coleção indexar: tipo/negócio (apartamento, kitnet, aluguel) com 1+ imóvel; o resto com 3+. */
export const minimoNoBairro = (c: Colecao): number => (c.grupo === 'tipos' ? 1 : 3);

export function colecoesDoBairro(doBairro: ImovelCard[], minimo?: number): { colecao: Colecao; total: number }[] {
  const vazio = lerFiltros(new URLSearchParams());
  return COLECOES.map((colecao) => ({ colecao, total: aplicarFiltros(doBairro, { ...vazio, ...colecao.filtro }).length })).filter((x) => x.total >= (minimo ?? minimoNoBairro(x.colecao)));
}

/** Coleções do bairro SEM as repetidas (conjunto igual ao do bairro inteiro ou ao de outra coleção): vão ao sitemap e aos links. */
export function colecoesUnicasDoBairro(doBairro: ImovelCard[], slugBairro: string, minimo?: number): { colecao: Colecao; total: number }[] {
  return colecoesDoBairro(doBairro, minimo).filter(({ colecao }) => !canonicaNoBairro(colecao, doBairro, slugBairro));
}

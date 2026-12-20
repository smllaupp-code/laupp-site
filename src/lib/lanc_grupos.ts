// Lançamentos vindos do ImobDeal (unidades offPlan com externalCode "LANC-<slug>-<unidade>"), agrupados por empreendimento.
// Funções puras (testáveis); a página só faz a leitura da API e chama estas. Extraído de pages/lancamentos/index.astro em 20/11/2026.
// Regras: sem R.I. não publica (lei 4.591/64, Samuel 10/11); o que já está na lista fixa não repete;
// o "preço" gravado no CRM era a ENTRADA; desde 27/11/2026 pode ser o VALOR TOTAL (decidirValorLanc decide por empreendimento);
// número da unidade nunca sai.
import type { ImovelCard } from './modelo';

export interface DetalheGrupo {
  empreendimentoNome?: string;
  riLancamento?: string;
  enderecoLancamento?: string;
  construtora?: string;
  entrega?: string;
  /** Parágrafos da descrição da unidade de referência (já sanitizados). Daqui sai o valor total e o fluxo. */
  descricao?: string[];
  /** Fotos do detalhe da unidade de referência (galeria da ficha). */
  fotos?: string[];
}

/** Fluxo de pagamento lido da frase "Condições: ..." da descrição (qualquer parte pode faltar; nunca estimado). */
export interface FluxoCrm {
  entrada?: number;
  mensais?: { n: number; valor: number };
  anuais?: { n: number; valor: number };
  chaves?: number;
  saldo?: number;
}

/** Faixa plausível de valor total de apartamento (fora disso = lixo, descarta). */
const TOTAL_MIN = 50000;
const TOTAL_MAX = 50000000;
/** "876.128" -> 876128; "876.128,50" -> 876128.5. Fora de 50 mil a 50 milhões = lixo, descarta. */
export function paraReais(t: string): number | undefined {
  const n = Number(t.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) && n >= TOTAL_MIN && n <= TOTAL_MAX ? n : undefined;
}
const VALOR = String.raw`R\$\s?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)`;
/** v2 (27/11/2026): espaços e quebras viram um espaço só antes das regex (sem caso lento com milhares de espaços). */
const normalizar = (texto: string | undefined): string => (texto ?? '').replace(/\s+/g, ' ');

// Frases aceitas (ver ENTRADA_TOTAL_2026-11-27.md). Todas com quantificador limitado ou sobre texto normalizado: sem ReDoS.
const RE_TOTAL = new RegExp(String.raw`valor\s+total(?:\s+da\s+unidade(?:\s+de\s+refer[êe]ncia)?)?\s*(?:é|e|de|:)?\s*(?:de\s+)?${VALOR}`, 'i');
const RE_TOTAL_DE = new RegExp(String.raw`\btotal\s+de\s+${VALOR}`, 'i');
const RE_ENTRADA = new RegExp(String.raw`entrada\s*(?:\([^)]{1,20}\)\s*)?(?:de|:)?\s*${VALOR}`, 'i');
const RE_VALOR_DE_ENTRADA = new RegExp(String.raw`${VALOR}\s+de\s+entrada\b`, 'i');
const RE_MARCADOR = /valor\s+anunciado\s+(?:é|e)\s+o\s+(?:valor\s+)?(da\s+entrada|total)\b/i;

/** VALOR TOTAL da unidade: "o valor total é R$ X", "o valor total da unidade de referência é R$ X" ou "total de R$ X". Sem a frase = undefined. */
export function extrairValorTotal(texto: string | undefined): number | undefined {
  const t = normalizar(texto);
  const m = RE_TOTAL.exec(t) ?? RE_TOTAL_DE.exec(t);
  return m ? paraReais(m[1]) : undefined;
}

const reais = (t: string | undefined): number | undefined => {
  if (!t) return undefined;
  const n = Number(t.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n <= 50000000 ? n : undefined;
};

/** Fluxo: "entrada de R$ ..." / "entrada (ato) de R$ ..." / "R$ ... de entrada"; "180 mensais de R$ ..."; "R$ ... nas chaves" / "na entrega das chaves"; "saldo de R$ ...". */
export function extrairFluxo(texto: string | undefined): FluxoCrm | undefined {
  const t = normalizar(texto);
  const ent = reais((RE_ENTRADA.exec(t) ?? RE_VALOR_DE_ENTRADA.exec(t))?.[1]);
  const mm = new RegExp(String.raw`(\d{1,3})\s+(?:parcelas?\s+)?mensa(?:l|is)\s+de\s+${VALOR}`, 'i').exec(t);
  const aa = new RegExp(String.raw`(\d{1,3})\s+(?:parcelas?\s+|intermedi[áa]rias?\s+)?anua(?:l|is)\s+de\s+${VALOR}`, 'i').exec(t);
  const chv = reais(new RegExp(String.raw`${VALOR}\s+(?:nas|na\s+entrega\s+das)\s+chaves`, 'i').exec(t)?.[1]);
  const sal = reais(new RegExp(String.raw`saldo(?:\s+(?:banc[áa]rio|financiado|direto|final))?\s*(?:de|:)?\s*${VALOR}`, 'i').exec(t)?.[1]);
  const valorMensal = reais(mm?.[2]);
  const valorAnual = reais(aa?.[2]);
  const fluxo: FluxoCrm = {
    ...(ent ? { entrada: ent } : {}),
    ...(mm && valorMensal ? { mensais: { n: Number(mm[1]), valor: valorMensal } } : {}),
    ...(aa && valorAnual ? { anuais: { n: Number(aa[1]), valor: valorAnual } } : {}),
    ...(chv ? { chaves: chv } : {}),
    ...(sal ? { saldo: sal } : {}),
  };
  return Object.keys(fluxo).length ? fluxo : undefined;
}

/** Marcador explícito da descrição: "O valor anunciado é o da entrada" (hoje) / "O valor anunciado é o valor total" ou "é o total" (ao regravar). */
export function lerMarcador(texto: string | undefined): 'entrada' | 'total' | undefined {
  const m = RE_MARCADOR.exec(normalizar(texto));
  if (!m) return undefined;
  return /entrada/i.test(m[1]) ? 'entrada' : 'total';
}

// ---------------------------------------------------------------- Entrada x valor total (27/11/2026, Samuel)
// O ImobDeal vai regravar o campo valor das unidades de ENTRADA (convenção antiga) para o VALOR TOTAL (convenção nova);
// a entrada continua na frase "Condições: entrada de R$ ...". O site decide sozinho, por empreendimento, olhando só a
// unidade de referência (menor preço). Nunca mistura rótulo: "Entrada a partir de" só com entrada; "A partir de" com total ou neutro.
/** 'entrada' = o valor do CRM é a entrada; 'total' = é o valor total; 'desconhecida' = nada prova (rótulo neutro "A partir de"). */
export type ConvencaoValor = 'entrada' | 'total' | 'desconhecida';
/** Preço do CRM a partir de 1,5 x a entrada da frase = é o total (entrada nunca chega perto do total). */
export const FOLGA_TOTAL = 1.5;
/** Sem a frase de entrada: preço do CRM a partir de 60% do total da descrição = é o total (tabela pode estar desatualizada). */
const FRACAO_DO_TOTAL = 0.6;
/** Teto da entrada quando o total da referência não foi lido: 5 x a entrada da referência. */
const TETO_SEM_TOTAL = 5;
const plausivelTotal = (n: number): number | null => (n >= TOTAL_MIN && n <= TOTAL_MAX ? n : null);

export interface DecisaoValor {
  convencaoValor: ConvencaoValor;
  /** Entrada da unidade de referência: a da frase; sem frase, o preço do CRM só quando o marcador diz que é a entrada. */
  entrada: number | null;
  /** Valor total: o da frase; sem frase, o preço do CRM na convenção 'total'; senão null (nunca inventa). */
  total: number | null;
}

const dec = (convencaoValor: ConvencaoValor, entrada: number | null, total: number | null): DecisaoValor => ({ convencaoValor, entrada, total });

/** Regra de decisão (função pura): preço do CRM e descrição da unidade de referência -> convenção, entrada e total.
 *  Número que contradiz o marcador vence (na janela de regravação a descrição pode estar desatualizada). */
export function decidirValorLanc(preco: number | null | undefined, texto: string | undefined): DecisaoValor {
  const p = typeof preco === 'number' && Number.isFinite(preco) && preco > 0 ? preco : null;
  const t = normalizar(texto);
  const fe = extrairFluxo(t)?.entrada ?? null;
  const tf = extrairValorTotal(t) ?? null;
  const marcador = lerMarcador(t);
  if (p === null) return dec(fe !== null ? 'entrada' : 'desconhecida', fe, tf);
  if (fe !== null) {
    if (p >= FOLGA_TOTAL * fe) return dec('total', fe, tf ?? plausivelTotal(p));
    return marcador === 'total' ? dec('desconhecida', null, tf) : dec('entrada', fe, tf);
  }
  if (marcador === 'total') return dec('total', null, tf ?? plausivelTotal(p));
  if (tf !== null && p >= FRACAO_DO_TOTAL * tf) return dec('total', null, tf);
  if (marcador === 'entrada') return dec('entrada', p, tf);
  return dec('desconhecida', null, tf);
}

/** Textos da tela por convenção (cabeçalhos das tabelas e "apartamento de menor ..."). */
export function rotulosValor(c: ConvencaoValor): { tipologia: string; unidade: string; ordem: string; referencia: string } {
  if (c === 'total') return { tipologia: 'A partir de', unidade: 'Valor total', ordem: 'Do menor para o maior valor total.', referencia: 'menor valor' };
  if (c === 'desconhecida') return { tipologia: 'A partir de', unidade: 'Valor', ordem: 'Do menor para o maior valor.', referencia: 'menor valor' };
  return { tipologia: 'Entrada a partir de', unidade: 'Entrada', ordem: 'Do menor para o maior valor de entrada.', referencia: 'menor entrada' };
}

/** Na convenção antiga, preço de unidade acima disto não é entrada (unidade já regravada com o total): não mostra. */
function tetoDaEntrada(d: DecisaoValor): number | null {
  if (d.convencaoValor !== 'entrada') return null;
  // Revisão independente (28/11): max(0,6 x total, 2 x entrada): entrada real alta (ex.: 335.300 com total 459.000) não some;
  // unidade já regravada com o total (470.000 contra entrada 29.900 e total 600.000) continua escondida.
  if (d.total !== null) return Math.max(d.total * FRACAO_DO_TOTAL, (d.entrada ?? 0) * 2);
  return d.entrada !== null ? d.entrada * TETO_SEM_TOTAL : null;
}

/** Valor da capa (home): entrada com "Entrada a partir de"; sem entrada, o "A partir de" (total ou neutro). null = sem valor. */
export function capaValorGrupo(g: Pick<GrupoLanc, 'entradaMin' | 'aPartirDe'>): { tipo: 'entrada' | 'a_partir'; valor: number } | null {
  if (g.entradaMin !== null) return { tipo: 'entrada', valor: g.entradaMin };
  return g.aPartirDe !== null ? { tipo: 'a_partir', valor: g.aPartirDe } : null;
}

/** Tipologia do grupo do CRM: dormitórios + área, quantidade e o menor valor (entrada ou total, conforme a convenção). */
export interface TipologiaCrm {
  chave: string;
  quartos: number | null;
  area: number | null;
  qtd: number;
  /** Menor valor exibível da tipologia, na convenção do grupo. */
  precoMin: number | null;
  /** Só na convenção 'entrada' (na 'total' e na 'desconhecida' a entrada por tipologia não é conhecida = null). */
  entradaMin: number | null;
  /** Só na convenção 'total'. */
  totalMin: number | null;
  rotulo: string;
}

export interface GrupoLanc {
  slug: string;
  nome: string;
  ri?: string;
  endereco?: string;
  bairro?: string;
  construtora?: string;
  entrega?: string;
  /** Previsão de entrega AAAA-MM (schema). */
  entregaIso?: string;
  foto?: string;
  /** Fotos extras do detalhe (sem repetir a capa), no máximo 5 no total. */
  fotos: string[];
  unidades: ImovelCard[];
  tipologias: TipologiaCrm[];
  /** ENTRADA da unidade de referência (menor preço): a da frase "Condições: entrada de R$ ..."; sem frase, o preço do CRM (convenção antiga). */
  entradaMin: number | null;
  /** Valor total da unidade de referência: o da frase; sem frase, o preço do CRM na convenção nova; senão null (não mostrar). */
  totalMin: number | null;
  /** Em que convenção o valor do CRM deste empreendimento está (27/11/2026). */
  convencaoValor: ConvencaoValor;
  /** Convenção 'entrada': preço de unidade acima disto não é entrada (já regravado com o total) e não aparece. null = sem teto. */
  tetoEntrada: number | null;
  /** Valor do rótulo "A partir de": entrada ('entrada'), total ('total') ou o preço do CRM sem afirmar o que é ('desconhecida'). */
  aPartirDe: number | null;
  /** Fluxo (mensais, chaves...) da mesma unidade de referência; só a ficha usa. */
  fluxo?: FluxoCrm;
  /** Slug da URL pública: o do item fixo que este grupo substitui (URL antiga continua) ou o próprio slug do CRM. */
  slugPublico: string;
  /** Slugs dos itens fixos que este grupo substituiu (por slug ou nome). */
  substitui: string[];
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const entregaTextoCrm = (e?: string): string | undefined => {
  const m = /^(\d{4})-(\d{2})/.exec(e ?? '');
  return m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? `${MESES[Number(m[2]) - 1]} de ${m[1]}` : undefined;
};

/** "Construtora X" sem repetir: se o nome já começa com "Construtora" (sem diferenciar caixa/acento), devolve como veio. */
export const construtoraTexto = (c: string | undefined): string | undefined => {
  const nome = c?.trim();
  if (!nome) return undefined;
  const plano = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  // Release 1 (27/11/2026): "Credlar Construtora" já diz o que é; sem "Construtora Credlar Construtora".
  // ("X Incorporadora" continua com o prefixo: decisão anterior coberta por teste em lanc_upgrade.test.mjs.)
  return /(^|\s)construtora(\s|$)/.test(plano) ? nome : `Construtora ${nome}`;
};

export const normNome = (t: string): string =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^(residencial|edificio|condominio)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Só cartões na planta com slug de lançamento. */
export function agruparPorSlug(imoveis: ImovelCard[]): Map<string, ImovelCard[]> {
  const mapa = new Map<string, ImovelCard[]>();
  for (const i of imoveis) {
    if (i.naPlanta && i.grupoLancamento) mapa.set(i.grupoLancamento, [...(mapa.get(i.grupoLancamento) ?? []), i]);
  }
  return mapa;
}

const porPreco = (a: ImovelCard, b: ImovelCard) => (a.preco ?? Number.POSITIVE_INFINITY) - (b.preco ?? Number.POSITIVE_INFINITY);

/** Valor da unidade a exibir na convenção do grupo; null = não mostrar (na antiga, preço acima do teto não é entrada). */
export function valorUnidade(g: Pick<GrupoLanc, 'tetoEntrada'>, preco: number | null | undefined): number | null {
  if (typeof preco !== 'number' || !Number.isFinite(preco)) return null;
  return g.tetoEntrada !== null && preco > g.tetoEntrada ? null : preco;
}

export function tipologiasCrm(unidades: ImovelCard[], convencao: ConvencaoValor = 'entrada', tetoEntrada: number | null = null): TipologiaCrm[] {
  const g = new Map<string, ImovelCard[]>();
  for (const u of unidades) {
    const k = `${u.quartos ?? 'x'}|${u.areaPrivativa ? Math.round(u.areaPrivativa) : 'x'}`;
    g.set(k, [...(g.get(k) ?? []), u]);
  }
  return [...g.entries()]
    .map(([chave, us]): TipologiaCrm => {
      const precos = us.map((u) => valorUnidade({ tetoEntrada }, u.preco)).filter((p): p is number => p !== null);
      const area = us.find((u) => u.areaPrivativa)?.areaPrivativa ?? null;
      const q = us[0].quartos ?? null;
      const rotulo = [q ? `${q} ${q === 1 ? 'quarto' : 'quartos'}` : '', area ? `${area.toLocaleString('pt-BR')} m²` : ''].filter(Boolean).join(', ') || 'tamanho único';
      const precoMin = precos.length ? Math.min(...precos) : null;
      return { chave, quartos: q, area, qtd: us.length, precoMin, entradaMin: convencao === 'entrada' ? precoMin : null, totalMin: convencao === 'total' ? precoMin : null, rotulo };
    })
    .sort((a, b) => (a.quartos ?? 99) - (b.quartos ?? 99) || (a.area ?? 0) - (b.area ?? 0));
}

export function montarGrupo(slug: string, unidades: ImovelCard[], d?: DetalheGrupo): GrupoLanc {
  const ordenadas = [...unidades].sort(porPreco);
  const textoDescricao = (d?.descricao ?? []).join(' ');
  // Unidade de referência = a de menor preço (a descrição do detalhe é a dela).
  const decisao = decidirValorLanc(ordenadas[0]?.preco, textoDescricao);
  const tetoEntrada = tetoDaEntrada(decisao);
  return {
    slug,
    nome: d?.empreendimentoNome ?? 'Lançamento em Praia Grande',
    ri: d?.riLancamento,
    endereco: d?.enderecoLancamento,
    bairro: ordenadas[0]?.bairro,
    construtora: d?.construtora,
    entrega: entregaTextoCrm(d?.entrega),
    entregaIso: entregaTextoCrm(d?.entrega) ? /^\d{4}-\d{2}/.exec(d?.entrega ?? '')?.[0] : undefined,
    foto: ordenadas[0]?.foto,
    fotos: [...new Set([ordenadas[0]?.foto, ...(d?.fotos ?? [])].filter((f): f is string => !!f))].slice(0, 5),
    unidades: ordenadas,
    tipologias: tipologiasCrm(ordenadas, decisao.convencaoValor, tetoEntrada),
    entradaMin: decisao.entrada,
    totalMin: decisao.total,
    convencaoValor: decisao.convencaoValor,
    tetoEntrada,
    aPartirDe: decisao.convencaoValor === 'entrada' ? decisao.entrada : decisao.convencaoValor === 'total' ? decisao.total : decisao.total ?? (typeof ordenadas[0]?.preco === 'number' ? ordenadas[0].preco : null),
    fluxo: extrairFluxo(textoDescricao),
    slugPublico: slug,
    substitui: [],
  };
}

type ItemFixo = { slug: string; nome: string };
const casaFixo = (g: Pick<GrupoLanc, 'slug' | 'nome'>, f: ItemFixo) => f.slug === g.slug || normNome(f.nome) === normNome(g.nome);

/** Lei (Samuel 10/11/2026): sem R.I. não é anunciado; ordem = menor entrada.
 *  20/11/2026: grupo do CRM com R.I. SUBSTITUI o item fixo de mesmo slug ou nome (antes era descartado): herda a URL do fixo. */
export function filtrarGrupos(grupos: GrupoLanc[], arquivo: ItemFixo[]): GrupoLanc[] {
  return grupos
    .filter((g) => !!g.ri && g.unidades.length > 0)
    .map((g) => {
      const iguais = arquivo.filter((f) => casaFixo(g, f));
      const fixo = iguais.find((f) => f.slug === g.slug) ?? iguais[0];
      return { ...g, slugPublico: fixo?.slug ?? g.slug, substitui: iguais.map((f) => f.slug) };
    })
    .sort((a, b) => (a.entradaMin ?? a.aPartirDe ?? Number.POSITIVE_INFINITY) - (b.entradaMin ?? b.aPartirDe ?? Number.POSITIVE_INFINITY));
}

/** Itens fixos que continuam na lista: os que nenhum grupo do CRM (com R.I. e unidades) substituiu. */
export function fixosRestantes<T extends ItemFixo>(arquivo: T[], gruposFiltrados: GrupoLanc[]): T[] {
  const fora = new Set(gruposFiltrados.flatMap((g) => g.substitui));
  return arquivo.filter((f) => !fora.has(f.slug));
}

/** Resolve /lancamentos/<slug> para um grupo do CRM: slug do CRM, slug público ou qualquer slug fixo que ele substituiu (URL antiga não dá 404). */
export function grupoDaUrl(gruposFiltrados: GrupoLanc[], slug: string | undefined): GrupoLanc | undefined {
  return slug ? gruposFiltrados.find((g) => g.slug === slug || g.slugPublico === slug || g.substitui.includes(slug)) : undefined;
}

// ---------------------------------------------------------------- Onda 1 (A4, 27/11/2026): 404 só quando não existe
/** Grupo do CRM que a ficha consegue montar (tem URL, nome e unidade). */
export const grupoServivel = (g: GrupoLanc): boolean => !!g.slugPublico && !!g.nome && g.unidades.length > 0;
/** Item fixo que a ficha fixa consegue montar (tem a foto do topo). */
export const fixoServivel = (f: ItemFixo & { img?: { hero?: { src?: string } } }): boolean => !!f.slug && !!f.img?.hero?.src;

export interface EstadoCrm {
  grupos: GrupoLanc[];
  /** true = a leitura do CRM falhou (não dá para saber se o slug existe lá). */
  falhou: boolean;
}
export type FichaLanc<T> = { tipo: 'crm'; grupo: GrupoLanc } | { tipo: 'fixo'; lanc: T } | { tipo: 'nao_existe' } | { tipo: 'indisponivel' };

/** /lancamentos/<slug>: CRM primeiro, depois o arquivo fixo (dado local); se o CRM falhou e o slug não é fixo = indisponível (503), nunca 404. */
export function decidirFichaLanc<T extends ItemFixo & { img?: { hero?: { src?: string } } }>(slug: string | undefined, crm: EstadoCrm, fixos: T[]): FichaLanc<T> {
  if (!slug) return { tipo: 'nao_existe' };
  const grupo = grupoDaUrl(crm.grupos.filter(grupoServivel), slug);
  if (grupo) return { tipo: 'crm', grupo };
  const lanc = fixos.find((f) => f.slug === slug && fixoServivel(f));
  if (lanc) return { tipo: 'fixo', lanc };
  return crm.falhou ? { tipo: 'indisponivel' } : { tipo: 'nao_existe' };
}

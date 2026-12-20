// Redirecionamentos do site antigo (Tecimob) → site novo, SEM cadeia (1 salto até uma página 200).
// 1) Tabela exata gerada do MAPA_301_TECIMOB.csv (scripts/gerar_mapa_301.mjs → mapa_301.json).
// 2) Padrões para URLs antigas que não estão na tabela (o Tecimob gerava muitas variações).
// Ordem de destino (bloco 1 do SEO, 06/11): o mesmo imóvel → o prédio → o bairro → o tipo/coleção → a lista. NUNCA a home.
// Sem equivalente nenhum (laboratórios, endpoints internos do site antigo) = 410 Gone.
import mapa from './mapa_301.json';
import { bairroFixo, slugBairro } from './bairros';
import { PREDIOS, citaPredio } from './predios';

interface Mapa301 {
  p: Record<string, string>;
  t: Record<string, string>;
  posts?: string[];
  /** Link curto do Tecimob /imovel/a/{ref} → índice do slug antigo em `slugs` (dado só de tipo/bairro/cidade, sem endereço). */
  a?: Record<string, number>;
  slugs?: string[];
}
const M = mapa as Mapa301;
const P = M.p;
const T = M.t;
const POSTS = new Set(M.posts ?? []);
const CURTO = M.a ?? {};
const SLUGS = M.slugs ?? [];

export interface Redirecionamento {
  /** Vazio quando status = 410. */
  destino: string;
  status: 301 | 302 | 410;
}

/** Slugs de tipo que mudaram de nome (release 1, 27/11/2026: "Semi detached" → "Casa geminada"). */
const TIPOS_RENOMEADOS: Record<string, string> = { 'semi-detached': 'casa-geminada' };

/** /imoveis?tipo=semi-detached (link antigo) → mesmo endereço com o slug novo; undefined se nada muda. */
export function destinoTipoAntigo(url: URL): string | undefined {
  if (!url.pathname.startsWith('/imoveis')) return undefined;
  const tipos = url.searchParams.getAll('tipo');
  if (!tipos.some((t) => t.split(',').some((s) => s in TIPOS_RENOMEADOS))) return undefined;
  const sp = new URLSearchParams(url.search);
  sp.delete('tipo');
  for (const t of tipos) sp.append('tipo', t.split(',').map((s) => TIPOS_RENOMEADOS[s] ?? s).join(','));
  // mantém a ordem original dos parâmetros: tipo volta para a posição em que estava
  const ordem = [...new URLSearchParams(url.search).keys()];
  const final = new URLSearchParams();
  for (const k of [...new Set(ordem)]) for (const v of sp.getAll(k)) final.append(k, v);
  return `${url.pathname}?${final.toString().replace(/%2C/gi, ',')}`;
}

export function normalizarCaminho(caminho: string): string {
  let p = caminho;
  try {
    p = decodeURI(p);
  } catch {
    /* mantém */
  }
  p = p.toLowerCase().replace(/\/+$/, '');
  return p === '' ? '/' : p;
}

const PREFIXOS_BAIRRO = /^(?:vila|balneario|balenario|jardim|cidade|parque)-/;

/** Slug de bairro conhecido a partir de um trecho ("balneario-maracana", "vila-guilhermina", "tupi"…). */
export function bairroConhecido(trecho: string): string | undefined {
  const tentativas = [trecho, trecho.replace(PREFIXOS_BAIRRO, ''), `vila-${trecho.replace(PREFIXOS_BAIRRO, '')}`];
  for (const t of tentativas) {
    const s = slugBairro(t.replace(/-/g, ' '));
    if (bairroFixo(s)) return bairroFixo(s)!.slug;
  }
  return undefined;
}

/** Bairro citado nas últimas palavras antes de "praia-grande" (tenta 3, 2 e 1 palavra). */
function bairroAntesDePraiaGrande(s: string): string | undefined {
  const i = s.lastIndexOf('praia-grande');
  if (i <= 0) return undefined;
  const palavras = s.slice(0, i).split(/[-.]+/).filter(Boolean);
  for (const n of [3, 2, 1]) {
    if (palavras.length < n) continue;
    const b = bairroConhecido(palavras.slice(-n).join('-'));
    if (b) return b;
  }
  return undefined;
}

/** Bairro dentro de um slug antigo ("…-no-bairro-vila-tupi-em-praia-grande-sp", com ou sem "em-"). */
function bairroDoSlugAntigo(s: string): string | undefined {
  const m = /no-bairro-(.+?)-(?:em-)?praia-grande-sp/.exec(s) ?? /^(?:o-que-fazer|predios|apartamentos?|imoveis)-(?:no-|na-|em-)?(.+?)-praia-grande/.exec(s);
  return m ? bairroConhecido(m[1]) : undefined;
}

/** Prédio do site novo citado no slug antigo (mesmo bairro, quando o slug cita um). */
function predioDoSlug(s: string, bairro?: string): string | undefined {
  const texto = s.replace(/[-.]+/g, ' ');
  const p = PREDIOS.find((x) => (!bairro || x.bairro === bairro) && citaPredio(texto, x));
  return p ? `/predio/${p.slug}` : undefined;
}

/**
 * Destino de um anúncio antigo do Tecimob pelo slug ("apartamento-a-venda-no-bairro-guilhermina-em-praia-grande-sp").
 * O código antigo do Tecimob NÃO é o código do ImobDeal (numeração diferente): nunca casar por número.
 */
export function destinoAnuncioAntigo(slug: string): string {
  if (!/praia-grande/.test(slug)) return '/imoveis'; // outra cidade (Santos, Mongaguá…): lista geral
  const bairro = bairroDoSlugAntigo(slug);
  if (bairro) return `/bairro/${bairro}`;
  if (/para-alugar|-aluguel/.test(slug)) return '/imoveis/aluguel';
  if (/^(apartamento|cobertura|flat|duplex)/.test(slug)) return '/imoveis/apartamento';
  if (/^(kitnet|kitinete|studio|conjugado)/.test(slug)) return '/imoveis/kitnet';
  return '/imoveis';
}

const GONE: Redirecionamento = { destino: '', status: 410 };

/** Lançamentos que saíram da lista (20/11/2026): 301 para a lista, nunca 404. */
export const LANC_SAIDOS: Record<string, string> = {
  '/lancamentos/erilio-soares-alves': '/lancamentos',
};

/** Rotas do aplicativo antigo do Tecimob (SPA em inglês) que o Google guardou. */
const ROTAS_SPA: Record<string, string> = {
  '/aboutus': '/sobre',
  '/privacypolicy': '/privacidade',
  '/contactus': '/contato',
  '/negotiateproperty': '/anunciar',
  '/post': '/blog',
  '/posts': '/blog',
  '/details': '/imoveis',
  '/custom': '/imoveis',
  '/properties': '/imoveis',
  '/imovel': '/imoveis',
  '/comprar': '/imoveis',
  '/alugar': '/imoveis/aluguel',
  '/parceiro': '/sobre',
};

function prediosOuBairro(k: string): string {
  const b = bairroAntesDePraiaGrande(k);
  return predioDoSlug(k.slice(1), b) ?? (b ? `/bairro/${b}` : '/predios');
}

export function resolverRedirecionamento(caminho: string): Redirecionamento | undefined {
  const k = normalizarCaminho(caminho);
  if (P[k]) return { destino: P[k], status: 301 };
  if (T[k]) return { destino: T[k], status: 302 };
  if (LANC_SAIDOS[k]) return { destino: LANC_SAIDOS[k], status: 301 };
  if (ROTAS_SPA[k]) return { destino: ROTAS_SPA[k], status: 301 };
  // Laboratórios e endpoints internos do site antigo: não há página equivalente.
  if (/^\/laboratorio-hotsite(?:-|$)/.test(k) || /^\/rest\/v\d+\//.test(k)) return GONE;
  // Link curto do Tecimob /imovel/a/{ref}: o mesmo destino do anúncio completo (pelo slug antigo, quando conhecido).
  const curto = /^\/imovel\/a\/(\d+)$/.exec(k);
  if (curto) {
    const i = CURTO[curto[1]];
    return { destino: i !== undefined && SLUGS[i] ? destinoAnuncioAntigo(SLUGS[i]) : '/imoveis', status: 301 };
  }
  if (/^\/imovel\/a(?:\/.*)?$/.test(k)) return { destino: '/imoveis', status: 301 };
  // Anúncio antigo /imovel/{slug}/{ref} (2 segmentos) ou /imovel/{slug} sem código (o site novo usa /imovel/{código}-…).
  const imovelAntigo = /^\/imovel\/([^/]+)\/([^/]+)$/.exec(k) ?? /^\/imovel\/([a-z][^/]*)$/.exec(k);
  if (imovelAntigo) {
    // Slug sem bairro ("apartamento-a-venda-em-praia-grande-sp"): o MESMO anúncio, pelo ref, pode ter o bairro no cadastro.
    const i = imovelAntigo[2] ? CURTO[imovelAntigo[2]] : undefined;
    const slug = !/-no-bairro-/.test(imovelAntigo[1]) && i !== undefined && SLUGS[i] ? SLUGS[i] : imovelAntigo[1];
    return { destino: destinoAnuncioAntigo(slug), status: 301 };
  }
  // Listas antigas do Tecimob (/comprar/…, /alugar/…).
  const lista = /^\/(comprar|alugar)\/(.+)$/.exec(k);
  if (lista) {
    const b = /\+(?:praia-grande-sp-)?([a-z0-9-]+)$/.exec(lista[2]);
    const bairro = b ? bairroConhecido(b[1]) : undefined;
    return { destino: bairro ? `/bairro/${bairro}` : lista[1] === 'alugar' ? '/imoveis/aluguel' : '/imoveis', status: 301 };
  }
  // Blog publicado (06/11): post antigo sem linha na tabela → post com o mesmo slug, senão o índice do blog (301).
  const postagem = /^\/postagem(?:\/([a-z0-9-]+))?$/.exec(k);
  if (postagem) return { destino: postagem[1] && POSTS.has(postagem[1]) ? `/blog/${postagem[1]}` : '/blog', status: 301 };
  if (/^\/(o-que-fazer|predios)-[a-z0-9-]+-praia-grande(-parte-\d+)?$/.test(k)) {
    const b = bairroDoSlugAntigo(k.slice(1)) ?? bairroAntesDePraiaGrande(k);
    return { destino: b ? `/bairro/${b}` : '/imoveis', status: 301 };
  }
  // Prédio antigo sem linha na tabela (aceita "." do Tecimob: "condominio-ed.verde-mar-…"): prédio → bairro → /predios.
  if (/^\/(condominio|residencial|edificio|ed)[-.][a-z0-9.-]+$/.test(k)) return { destino: prediosOuBairro(k), status: 301 };
  return undefined;
}

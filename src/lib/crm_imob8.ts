// Fonte de imóveis = API pública do CRM Imob8 (FONTE_IMOVEIS=crm). Só leitura, roda no servidor.
//   Lista:   GET {BASE}/imoveis?page=N&pageSize=100  -> { imoveis[], total, page, pageSize, site }
//   Detalhe: GET {BASE}/imoveis/:code                -> { imovel, imobiliaria }
// Política (igual à do portal antigo): memória do isolate com TTL curto -> última cópia boa -> (lista) o chamador cai
// na fonte antiga. NUNCA lança: devolve `undefined` / `{ ok:false }`. A lista só vale se TODAS as páginas vierem
// (lista parcial faria imóvel existente virar 404).
import type { ImovelCard, ImovelDetalhe, Portal, UnidadeEmpreendimento } from './modelo';
import { CORRETOR_PADRAO, limparTextoLivre, publicavel, urlSegura } from './imobdeal/sanitizar';
import { paraInteiro, paraNumero, rotuloCategoria } from './formatar';
import { slugImovel } from './slug_imovel';
import { CATALOGO_CARACS } from './vitrine';

export const CRM_BASE = 'https://crm.laupp.com.br/p/api/site/laupp';
const PAGE_SIZE = 100;
const MAX_PAGINAS = 20;
const TEMPO_LIMITE_MS = 6000;
export const TTL_LISTA_MS = 60_000;
export const TTL_DETALHE_MS = 240_000;

type Bruto = Record<string, unknown>;
const obj = (v: unknown): Bruto => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Bruto) : {});
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const txt = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined);
const bool = (v: unknown): boolean => v === true;

// ---------------------------------------------------------------- relógio/fetch injetáveis (só teste)
let relogio: () => number = () => Date.now();
let buscador: typeof fetch = (...a) => fetch(...a);
const memoriaLista: { em: number; portal?: Portal } = { em: 0 };
let listaBoa: Portal | undefined;
let listaEmAndamento: Promise<Portal | undefined> | undefined;
const memoriaDetalhe = new Map<string, { em: number; det: ImovelDetalhe }>();
const detalheBom = new Map<string, ImovelDetalhe>();
export const _teste = {
  fetch(fn: typeof fetch): void {
    buscador = fn;
  },
  relogio(fn: () => number): void {
    relogio = fn;
  },
  reiniciar(): void {
    memoriaLista.em = 0;
    memoriaLista.portal = undefined;
    listaBoa = undefined;
    listaEmAndamento = undefined;
    memoriaDetalhe.clear();
    detalheBom.clear();
    relogio = () => Date.now();
  },
};

async function getJson(url: string): Promise<{ status: number; json?: unknown }> {
  try {
    const r = await buscador(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(TEMPO_LIMITE_MS) });
    if (!r.ok) return { status: r.status };
    return { status: r.status, json: await r.json() };
  } catch {
    return { status: 0 };
  }
}

// ---------------------------------------------------------------- conversão
function precos(b: Bruto, venda: boolean, aluguel: boolean): { preco: number | null; precoAluguel: number | null; sobConsulta: boolean } {
  const preco = paraNumero(b.valorVenda) ?? null; // o CRM já manda null quando o preço está oculto
  const precoAluguel = paraNumero(b.valorLocacao) ?? null;
  const sobConsulta = (venda && preco === null) || (!venda && aluguel && precoAluguel === null);
  return { preco, precoAluguel, sobConsulta };
}

function grupoLancamento(v: unknown): string | undefined {
  const m = /^LANC-([a-z0-9]+(?:-[a-z0-9]+)*)-[^-]+$/i.exec(txt(v) ?? '');
  return m ? m[1].toLowerCase().slice(0, 60) : undefined;
}

const CHAVES_CATALOGO = new Set(CATALOGO_CARACS.map((c) => c.chave));
const urls = (v: unknown): string[] => lista(v).map((x) => urlSegura(typeof x === 'string' ? x : obj(x).url)).filter((u): u is string => !!u);

export function cardDoCrm(v: unknown): ImovelCard | undefined {
  const b = obj(v);
  const codigo = paraInteiro(b.code);
  if (codigo === undefined) return undefined;
  const venda = bool(b.paraVenda);
  const aluguel = bool(b.paraLocacao);
  const categoria = txt(b.categoria) ?? 'OUTRO';
  const vistaMar = bool(b.vistaMar) || bool(b.frenteMar);
  const naPlanta = bool(b.naPlanta);
  const fotos = urls(b.fotos);
  const foto = urlSegura(b.fotoPrincipal) ?? fotos[0];
  const nomeCorretor = txt(obj(b.corretor).nome);
  const iptuAnual = paraNumero(b.iptuAnual);
  const carac = lista(b.caracteristicasChaves).filter((c): c is string => typeof c === 'string' && CHAVES_CATALOGO.has(c));
  return {
    id: String(codigo), // no CRM o detalhe é por código
    origemCrm: true,
    codigo,
    slug: slugImovel({
      categoriaRotulo: rotuloCategoria(categoria),
      quartos: paraInteiro(b.dormitorios),
      frenteMar: bool(b.frenteMar),
      vistaMar,
      mobiliado: b.mobiliado === true,
      bairro: txt(b.bairro),
    }),
    titulo: limparTextoLivre(txt(b.name) ?? rotuloCategoria(categoria)),
    categoria,
    categoriaRotulo: rotuloCategoria(categoria),
    bairro: txt(b.bairro),
    cidade: txt(b.cidade),
    uf: undefined, // sem equivalente no CRM
    venda,
    aluguel,
    ...precos(b, venda, aluguel),
    quartos: paraInteiro(b.dormitorios),
    banheiros: paraInteiro(b.banheiros),
    suites: paraInteiro(b.suites),
    vagas: paraInteiro(b.vagas),
    areaPrivativa: paraNumero(b.area),
    status: txt(b.status),
    foto,
    atualizadoEm: txt(b.updatedAt),
    empreendimento: bool(b.isEnterprise) || bool(b.eh_empreendimento),
    naPlanta,
    grupoLancamento: naPlanta ? grupoLancamento(b.externalCode) : undefined,
    mobiliado: b.mobiliado === true,
    semiMobiliado: false, // sem equivalente (mobiliado vem como bool/null)
    decorado: bool(b.decorado),
    vistaMar,
    frenteMar: bool(b.frenteMar),
    quadraMar: bool(b.quadraMar),
    aceitaPet: bool(b.aceitaPet),
    aceitaFinanciamento: bool(b.aceitaFinanciamento),
    aceitaPermuta: bool(b.aceitaPermuta),
    aceitaParcelamento: bool(b.aceitaParcelamento),
    criadoEm: txt(b.criadoEm),
    corretor: nomeCorretor ? { nome: nomeCorretor.replace(/\s+/g, ' ') } : CORRETOR_PADRAO,
    fotos: fotos.length ? fotos : undefined,
    condominio: paraNumero(b.valorCondominio),
    iptu: iptuAnual !== undefined ? Math.round((iptuAnual / 12) * 100) / 100 : undefined,
    carac,
    distanciaMar: (() => {
      const d = paraNumero(b.distanciaMar);
      return d !== undefined && d >= 0 ? d : undefined;
    })(),
  };
}

export function portalDoCrm(itens: unknown[], origem: string): Portal {
  const imoveis = itens
    .map(cardDoCrm)
    .filter((c): c is ImovelCard => !!c)
    .filter(publicavel);
  const porCodigo = new Map(itens.map((i) => [String(paraInteiro(obj(i).code)), obj(i)]));
  const destaquesIds = imoveis.filter((c) => bool(porCodigo.get(c.id)?.destaque)).map((c) => c.id);
  return { imoveis, destaquesIds, bairros: [], corretoresDaImobiliaria: [], origem, lidoEm: new Date(relogio()).toISOString() };
}

export function detalheDoCrm(v: unknown, card: ImovelCard): ImovelDetalhe {
  const d = obj(obj(v).imovel);
  const proibidos = {};
  const paragrafos = lista(d.descricaoParagrafos).filter((p): p is string => typeof p === 'string');
  const descricao = (paragrafos.length ? paragrafos : txt(d.descricao) ? [txt(d.descricao) as string] : [])
    .map((p) => limparTextoLivre(p, proibidos))
    .filter(Boolean);
  const fotos = [...new Set([...urls(d.fotosDetalhe), ...urls(d.fotos), ...(card.foto ? [card.foto] : [])])];
  const categoriasFotos = lista(d.fotosPorCategoria)
    .map((c) => ({ nome: txt(obj(c).nome), fotos: urls(obj(c).fotos) }))
    .filter((c): c is { nome: string; fotos: string[] } => !!c.nome && c.fotos.length > 0);
  const caracteristicas = [...new Set(lista(d.caracteristicas).filter((c): c is string => typeof c === 'string').map((c) => limparTextoLivre(c, proibidos)).filter(Boolean))];
  const unidades = lista(d.unidades)
    .map((u): UnidadeEmpreendimento | undefined => {
      const o = obj(u);
      return paraInteiro(o.code) === undefined && o.valorVenda === undefined
        ? undefined
        : { codigo: paraInteiro(o.code), titulo: txt(o.name), quartos: paraInteiro(o.dormitorios), areaPrivativa: paraNumero(o.area), preco: paraNumero(o.valorVenda) ?? null, status: txt(o.status) };
    })
    .filter((u): u is UnidadeEmpreendimento => !!u);
  const video = txt(d.video);
  const iptuAnual = paraNumero(d.iptuAnual);
  return {
    ...card,
    ...precos({ valorVenda: d.valorVenda ?? card.preco, valorLocacao: d.valorLocacao ?? card.precoAluguel }, card.venda, card.aluguel),
    descricao,
    subtitulo: txt(d.subtitulo),
    andar: undefined, // regra do Samuel: andar nunca vai ao site
    construtora: txt(d.construtora),
    empreendimentoNome: txt(d.empreendimentoNome),
    entrega: txt(d.entrega) ?? (/^\d{4}-\d{2}/.exec(txt(d.dataEntrega) ?? '')?.[0]),
    enderecoLancamento: card.naPlanta ? txt(d.enderecoLancamento) : undefined,
    riLancamento: card.naPlanta ? txt(d.riLancamento) : undefined,
    fotos,
    categoriasFotos,
    plantas: urls(d.plantas),
    caracteristicas,
    video: video && /^https:\/\//i.test(video) ? video : undefined,
    iptuMensal: iptuAnual !== undefined ? iptuAnual / 12 : undefined,
    condominio: paraNumero(d.valorCondominio) ?? card.condominio,
    areaConstruida: paraNumero(d.areaConstruida),
    areaTerreno: paraNumero(d.areaTerreno),
    areaTotal: paraNumero(d.areaTotal),
    distanciaMar: card.distanciaMar,
    unidades,
    parecidos: [], // sem equivalente: dados.ts completa por bairro/tipo/preço
    atualizadoEm: txt(d.updatedAt) ?? card.atualizadoEm,
  };
}

// ---------------------------------------------------------------- lista (todas as páginas)
async function baixarLista(): Promise<Portal | undefined> {
  const todos: unknown[] = [];
  let total = Infinity;
  for (let pagina = 1; pagina <= MAX_PAGINAS && todos.length < total; pagina++) {
    const r = await getJson(`${CRM_BASE}/imoveis?page=${pagina}&pageSize=${PAGE_SIZE}`);
    const j = obj(r.json);
    if (r.status !== 200 || !Array.isArray(j.imoveis)) return undefined;
    const t = paraInteiro(j.total);
    if (t === undefined) return undefined;
    total = t;
    if (j.imoveis.length === 0) break;
    todos.push(...j.imoveis);
  }
  if (todos.length < total) return undefined; // incompleta: não vale
  return portalDoCrm(todos, 'api');
}

/** Lista de imóveis do CRM como Portal. Cache de 60 s; falhou -> última cópia boa; sem cópia -> undefined (chamador usa a fonte antiga). */
export async function obterPortalCrm(): Promise<Portal | undefined> {
  if (memoriaLista.portal && relogio() - memoriaLista.em < TTL_LISTA_MS) return memoriaLista.portal;
  listaEmAndamento ??= baixarLista().finally(() => {
    listaEmAndamento = undefined;
  });
  const novo = await listaEmAndamento;
  if (novo) {
    memoriaLista.em = relogio();
    memoriaLista.portal = novo;
    listaBoa = novo;
    return novo;
  }
  return listaBoa ? { ...listaBoa, origem: 'copia-boa' } : undefined;
}

// ---------------------------------------------------------------- detalhe
export type ResultadoDetalheCrm = { ok: true; imovel: ImovelDetalhe; origem: 'api' | 'memoria' | 'copia-boa'; obtidoEm: number } | { ok: false; motivo: 'nao_encontrado' | 'erro' };

export async function obterDetalheCrm(card: ImovelCard): Promise<ResultadoDetalheCrm> {
  if (!/^\d{1,12}$/.test(card.id)) return { ok: false, motivo: 'nao_encontrado' };
  const mem = memoriaDetalhe.get(card.id);
  if (mem && relogio() - mem.em < TTL_DETALHE_MS && mem.det.atualizadoEm === card.atualizadoEm) return { ok: true, imovel: mem.det, origem: 'memoria', obtidoEm: mem.em };
  const r = await getJson(`${CRM_BASE}/imoveis/${encodeURIComponent(card.id)}`);
  if (r.status === 404 || r.status === 403) return { ok: false, motivo: 'nao_encontrado' };
  if (r.status === 200 && obj(obj(r.json).imovel).code !== undefined) {
    const det = detalheDoCrm(r.json, card);
    const em = relogio();
    memoriaDetalhe.set(card.id, { em, det });
    detalheBom.set(card.id, det);
    return { ok: true, imovel: det, origem: 'api', obtidoEm: em };
  }
  const boa = detalheBom.get(card.id);
  return boa ? { ok: true, imovel: boa, origem: 'copia-boa', obtidoEm: memoriaDetalhe.get(card.id)?.em ?? 0 } : { ok: false, motivo: 'erro' };
}

/** Só o que já está em memória (sitemap). Nunca chama a rede. */
export function detalheCrmEmCache(card: ImovelCard): ImovelDetalhe | undefined {
  return memoriaDetalhe.get(card.id)?.det ?? detalheBom.get(card.id);
}

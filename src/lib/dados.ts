// Camada de dados do site: UMA leitura do /portal alimenta home, busca, filtros, destaques, bairros e sitemap.
// Filtro e paginação são feitos aqui, em memória (guia, item 4). Cards nunca chamam o detalhe (item 5).
import type { Bairro, ImovelCard, ImovelDetalhe, Portal } from './modelo';
import type { OrigemDado } from './frescor';
import { lerDetalheBruto, lerDetalheSoCache, lerPortalBruto } from './imobdeal/api';
import { sanitizarDetalhe, sanitizarPortal } from './imobdeal/sanitizar';
import { nomeBairro, slugBairro } from './bairros';
import { enriquecer, obterVitrine } from './vitrine';
import { config } from './config';
import { detalheCrmEmCache, obterDetalheCrm, obterPortalCrm } from './crm_imob8';

let ultimoBruto: unknown;
let ultimoPortal: Portal | undefined;
let ultimaVitrine: unknown;

export async function obterPortal(): Promise<Portal> {
  // FONTE_IMOVEIS=crm: lista do CRM Imob8 (já traz fotos, condomínio, IPTU e características: sem Vitrine). Falhou sem cópia boa → fonte antiga.
  if (config().fonteImoveis === 'crm') {
    const crm = await obterPortalCrm();
    if (crm) return { ...crm, imoveis: marcarNovos(crm.imoveis) };
  }
  const { dados, origem } = await lerPortalBruto();
  // Mesma resposta bruta (vinda do cache em memória) → reaproveita a versão já sanitizada.
  const { dados: vitrine } = await obterVitrine(); // fotos[], condomínio, IPTU, características (cache + reserva)
  if (dados === ultimoBruto && ultimoPortal && vitrine === ultimaVitrine) return ultimoPortal;
  ultimoBruto = dados;
  ultimaVitrine = vitrine;
  const base = sanitizarPortal(dados, origem);
  ultimoPortal = { ...base, imoveis: marcarNovos(enriquecer(base.imoveis, vitrine)) };
  return ultimoPortal;
}

/** Selo NOVO honesto: só quem tem cadastro de até 14 dias; e se mais de 40% da carteira é nova, o selo não diferencia
 *  ninguém (vira ruído em todos os cartões) e some. Nesse caso a data de cadastro aparece na ficha. */
export const DIAS_NOVO = 14;
const LIMITE_NOVOS = 0.4;
export function marcarNovos(imoveis: ImovelCard[], agora = Date.now()): ImovelCard[] {
  const recente = (i: ImovelCard): boolean => {
    const t = i.criadoEm ? Date.parse(i.criadoEm) : NaN;
    return Number.isFinite(t) && agora - t >= 0 && agora - t <= DIAS_NOVO * 24 * 3600 * 1000;
  };
  const novos = imoveis.filter(recente).length;
  const diferencia = imoveis.length > 0 && novos / imoveis.length <= LIMITE_NOVOS;
  return imoveis.map((i) => ({ ...i, novoSelo: diferencia && recente(i) }));
}

const porData = (a: ImovelCard, b: ImovelCard): number => (b.criadoEm ?? '').localeCompare(a.criadoEm ?? '');

/** Destaques = buildingsEmphasis. FALLBACK (hoje a lista vem vazia): os mais recentes por createdAt. */
export function destaques(portal: Portal, quantos = 6): ImovelCard[] {
  const porId = new Map(portal.imoveis.map((i) => [i.id, i]));
  // 12/11/2026 (Samuel): imóvel NA PLANTA nunca entra em destaque, nem marcado no ImobDeal: vai só em Lançamentos.
  const escolhidos = portal.destaquesIds.map((id) => porId.get(id)).filter((i): i is ImovelCard => !!i && !i.naPlanta);
  if (escolhidos.length > 0) return escolhidos.slice(0, quantos); // ordem definida no ImobDeal
  // Fallback: com foto primeiro (mais recentes), sem foto por último.
  const comFoto = (i: ImovelCard): number => (i.foto ? 0 : 1);
  // 10/11/2026: lançamento na planta fica na seção de lançamentos, não nos destaques automáticos.
  return portal.imoveis.filter((i) => !i.naPlanta).sort((a, b) => comFoto(a) - comFoto(b) || porData(a, b)).slice(0, quantos);
}

export function recentes(portal: Portal, quantos = 6): ImovelCard[] {
  return portal.imoveis.filter((i) => !i.naPlanta).sort(porData).slice(0, quantos);
}

/** Bairros = locations (com buildingsIds). FALLBACK (hoje vazio): agrupa os imóveis por `neighborhood`. */
export function bairros(portal: Portal): Bairro[] {
  if (portal.bairros.length > 0) return portal.bairros;
  const grupos = new Map<string, Bairro>();
  for (const i of portal.imoveis) {
    if (!i.bairro) continue;
    const slug = slugBairro(i.bairro);
    const g = grupos.get(slug) ?? { nome: nomeBairro(i.bairro), slug, ids: [] };
    grupos.set(slug, { ...g, ids: [...g.ids, i.id] });
  }
  return [...grupos.values()].sort((a, b) => b.ids.length - a.ids.length || a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function porCodigo(portal: Portal, codigo: number): ImovelCard | undefined {
  return portal.imoveis.find((i) => i.codigo === codigo);
}

export function porIds(portal: Portal, ids: string[]): ImovelCard[] {
  const porId = new Map(portal.imoveis.map((i) => [i.id, i]));
  return ids.map((id) => porId.get(id)).filter((i): i is ImovelCard => !!i);
}

export function urlImovel(i: Pick<ImovelCard, 'codigo' | 'slug'>): string {
  return `/imovel/${i.codigo}${i.slug ? `-${i.slug}` : ''}`;
}

export type ResultadoDetalhe = { ok: true; imovel: ImovelDetalhe; origem?: OrigemDado; obtidoEm?: number } | { ok: false; status: number };

/** Detalhe só na página do imóvel, com {id} = buildings[i].id. 404/403 → indisponível, sem retry. */
export async function obterDetalhe(card: ImovelCard): Promise<ResultadoDetalhe> {
  if (config().fonteImoveis === 'crm' && card.origemCrm) {
    const r = await obterDetalheCrm(card);
    if (r.ok) return { ok: true, imovel: r.imovel, origem: r.origem === 'memoria' ? 'memoria' : r.origem === 'copia-boa' ? 'copia-boa' : 'api', obtidoEm: r.obtidoEm };
    if (r.motivo === 'nao_encontrado') return { ok: false, status: 404 };
    throw new Error('CRM indisponível (detalhe)'); // a ficha mostra 503 amigável, não 404
  }
  const r = await lerDetalheBruto(card.id, { atualizadoNaLista: card.atualizadoEm });
  if (!r.ok) return { ok: false, status: r.status };
  return { ok: true, imovel: sanitizarDetalhe(r.dados, card), origem: r.origem, obtidoEm: r.obtidoEm };
}

/** Detalhe já guardado em cache (sem chamar a API). undefined = ninguém abriu o imóvel nos últimos 7 dias. */
export async function detalheEmCache(card: ImovelCard): Promise<ImovelDetalhe | undefined> {
  if (config().fonteImoveis === 'crm' && card.origemCrm) return detalheCrmEmCache(card);
  try {
    const bruto = await lerDetalheSoCache(card.id);
    return bruto === undefined ? undefined : sanitizarDetalhe(bruto, card);
  } catch {
    return undefined;
  }
}

/** Parecidos: similarBuildings do detalhe, resolvidos pela listagem; completa com o mesmo bairro/tipo. */
export function parecidos(portal: Portal, imovel: ImovelDetalhe, quantos = 3): ImovelCard[] {
  const daApi = porIds(portal, imovel.parecidos);
  // Imóvel pronto não sugere lançamento na planta como "parecido" (e vice-versa).
  const mesmoEstagio = (i: ImovelCard): boolean => !!i.naPlanta === !!portal.imoveis.find((x) => x.id === imovel.id)?.naPlanta;
  const extra = portal.imoveis.filter(
    (i) => i.id !== imovel.id && !daApi.some((d) => d.id === i.id) && mesmoEstagio(i) && (i.bairro === imovel.bairro || i.categoria === imovel.categoria),
  );
  // Semelhantes: mesmo bairro e tipo primeiro, depois faixa de preço próxima (±30%).
  const base = portal.imoveis.find((x) => x.id === imovel.id);
  const preco = base?.preco ?? imovel.preco;
  const nota = (i: ImovelCard): number =>
    (i.bairro === imovel.bairro ? 2 : 0) + (i.categoria === imovel.categoria ? 2 : 0) + (preco && i.preco && Math.abs(i.preco - preco) / preco <= 0.3 ? 1 : 0);
  extra.sort((a, b) => nota(b) - nota(a));
  return [...daApi, ...extra].slice(0, quantos);
}

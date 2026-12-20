// Carrega os lançamentos do CRM (ImobDeal) já agrupados, filtrados (R.I. + unidades) e prontos para substituir os itens fixos.
// Usado por /lancamentos e /lancamentos/[slug]. 1 detalhe por empreendimento (o da unidade de menor entrada), nunca 1 por unidade.
import { obterDetalhe, obterPortal } from './dados';
import { agruparPorSlug, filtrarGrupos, montarGrupo, type EstadoCrm, type GrupoLanc } from './lanc_grupos';

export async function carregarGruposCrm(arquivo: { slug: string; nome: string }[]): Promise<GrupoLanc[]> {
  return (await carregarGruposCrmEstado(arquivo)).grupos;
}

/** Onda 1 (A4, 27/11/2026): diz também se a leitura FALHOU (antes virava lista vazia muda e a ficha dava 404). */
export async function carregarGruposCrmEstado(arquivo: { slug: string; nome: string }[]): Promise<EstadoCrm> {
  try {
    const portal = await obterPortal();
    const brutos: GrupoLanc[] = [];
    for (const [slug, uns] of agruparPorSlug(portal.imoveis)) {
      const primeira = [...uns].sort((x, y) => (x.preco ?? Number.POSITIVE_INFINITY) - (y.preco ?? Number.POSITIVE_INFINITY))[0];
      const det = await obterDetalhe(primeira).catch(() => undefined);
      brutos.push(montarGrupo(slug, uns, det && det.ok ? det.imovel : undefined));
    }
    return { grupos: filtrarGrupos(brutos, arquivo), falhou: false };
  } catch {
    return { grupos: [], falhou: true };
  }
}

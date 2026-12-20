// Dados reais da carteira para a "recompensa" do fluxo Venda seu imóvel (feito pela sessão Laupp_Core · 20/12/2026).
// Só contagem e mediana de R$/m² por bairro e grupo de tipo, calculadas dos imóveis À VENDA já publicados no site.
// Nunca sai código, preço individual, endereço ou dado de proprietário: só números agregados.
// Bairro com menos de MIN_AMOSTRA imóveis não mostra mediana (poucos dados enganam).
import type { ImovelCard } from './modelo.ts';

export const MIN_AMOSTRA = 3;

export type GrupoTipo = 'apartamento' | 'casa' | 'outro';

export interface EstatBairro {
  /** Imóveis à venda (todos os tipos) no bairro. */
  n: number;
  /** Por grupo de tipo: quantidade e mediana de R$/m² (null = amostra pequena ou sem área). */
  grupos: Partial<Record<GrupoTipo, { n: number; m2: number | null }>>;
}

export interface EstatVenda {
  /** Chave = slug do bairro. */
  bairros: Record<string, EstatBairro>;
  cidade: { n: number; m2: number | null };
}

const CATEGORIAS_APTO = new Set(['APARTMENT', 'APARTAMENTO', 'PENTHOUSE', 'COBERTURA', 'DUPLEX', 'GARDEN', 'FLAT', 'STUDIO', 'KITNET', 'LOFT']);
const CATEGORIAS_CASA = new Set(['HOUSE', 'CASA', 'TOWNHOUSE', 'SOBRADO', 'CONDOMINIUM_HOUSE', 'CASA_CONDOMINIO']);

export function grupoDoTipo(categoria: string | undefined): GrupoTipo {
  const c = (categoria ?? '').toUpperCase().replace(/[\s-]+/g, '_');
  if (CATEGORIAS_APTO.has(c)) return 'apartamento';
  if (CATEGORIAS_CASA.has(c)) return 'casa';
  return 'outro';
}

/** Grupo de tipo a partir da escolha do fluxo (cartões). */
export function grupoDaEscolha(tipo: string): GrupoTipo {
  if (['apartamento', 'cobertura', 'kitnet'].includes(tipo)) return 'apartamento';
  if (['casa', 'sobrado'].includes(tipo)) return 'casa';
  return 'outro';
}

export function mediana(valores: number[]): number | null {
  if (valores.length === 0) return null;
  const v = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(v.length / 2);
  return v.length % 2 ? v[meio] : Math.round((v[meio - 1] + v[meio]) / 2);
}

function m2Do(i: ImovelCard): number | null {
  if (!i.preco || !i.areaPrivativa || i.areaPrivativa < 15 || i.areaPrivativa > 1500) return null;
  const v = i.preco / i.areaPrivativa;
  // Descarta valor fora do plausível (erro de cadastro): R$ 1.500 a R$ 40.000 por m².
  return v >= 1500 && v <= 40000 ? Math.round(v) : null;
}

/** `slugDe` = slugBairro do site (injetado para a função ficar pura e testável sem o resto do site). */
export function estatisticasVenda(imoveis: ImovelCard[], slugDe: (nome: string) => string): EstatVenda {
  const venda = imoveis.filter((i) => i.venda && !i.naPlanta && !i.empreendimento);
  const porBairro = new Map<string, ImovelCard[]>();
  for (const i of venda) {
    if (!i.bairro) continue;
    const slug = slugDe(i.bairro);
    porBairro.set(slug, [...(porBairro.get(slug) ?? []), i]);
  }
  const resumo = (lista: ImovelCard[]): { n: number; m2: number | null } => {
    const m2s = lista.map(m2Do).filter((v): v is number => v !== null);
    return { n: lista.length, m2: m2s.length >= MIN_AMOSTRA ? mediana(m2s) : null };
  };
  const bairros: Record<string, EstatBairro> = {};
  for (const [slug, lista] of porBairro) {
    const grupos: EstatBairro['grupos'] = {};
    for (const g of ['apartamento', 'casa', 'outro'] as const) {
      const doGrupo = lista.filter((i) => grupoDoTipo(i.categoria) === g);
      if (doGrupo.length) grupos[g] = resumo(doGrupo);
    }
    bairros[slug] = { n: lista.length, grupos };
  }
  return { bairros, cidade: resumo(venda) };
}

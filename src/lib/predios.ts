// Páginas de prédio /predio/{slug} (B2/P1, 06/11). Lote 1 = os 30 prédios do site antigo com mais impressões no
// Search Console (16 meses) e bairro CONFIRMADO pela própria URL antiga. Os dados ficam em predios.json (o script
// scripts/gerar_mapa_301.mjs lê o mesmo arquivo para trocar o 301 antigo "prédio → bairro" por "prédio → /predio/").
// Regra do Samuel: SÓ nome do prédio + bairro. Nunca rua, número, CEP, unidade ou coordenada.
// Imóveis do prédio: casados pelo NOME no título do card (dado da listagem, sem chamar o detalhe = sem N+1).
import dados from './predios.json';
import type { ImovelCard } from './modelo';
import { semAcento } from './formatar';

export interface Predio {
  slug: string;
  nome: string;
  /** slug canônico do bairro (lib/bairros.ts) */
  bairro: string;
  /** Formas do nome que identificam o prédio num título ou descrição (minúsculas, sem acento). */
  termos: string[];
  /** Caminhos do site antigo (Tecimob) que fazem 301 para esta página. */
  antigos: string[];
  impressoes16m: number;
  /** Data em que o bairro foi confirmado por pessoa/base própria quando o slug antigo não o traz (AAAA-MM-DD). */
  bairroConfirmadoEm?: string;
  /** Fatos confirmados (com fonte no próprio texto). Vazio = só o que é seguro dizer pelo bairro. */
  fatos?: string[];
  lancamento?: boolean;
  /** ESPAÇO HOTSITE (v5): landing do prédio com capa, galeria, lazer, imóveis (códigos), mapa do bairro, FAQ e lead.
   *  `campanha` vira a origem do lead (utm_campaign); `noindex` para hotsite só de campanha. */
  hotsite?: { codigos: number[]; campanha?: string; noindex?: boolean };
  /** Data real da última alteração do conteúdo da página (AAAA-MM-DD): vira o lastmod do sitemap. */
  atualizado?: string;
}

/** Mínimo de fatos próprios (com fonte) para a página de prédio comum ser indexável (plano SEO item 6, 06/11). */
export const MIN_FATOS_PREDIO = 3;

/**
 * Prédio indexável = hotsite (imóveis publicados + lazer da ficha) ou 3+ fatos próprios com fonte. Abaixo disso a página
 * continua 200 (destino dos 301 do site antigo e do "avise-me"), mas com `noindex, follow` e FORA do sitemap, até ter fato.
 * Nunca inventar fato para passar do limite.
 */
export function predioIndexavel(p: Predio): boolean {
  if (p.hotsite) return p.hotsite.noindex !== true;
  return (p.fatos?.length ?? 0) >= MIN_FATOS_PREDIO;
}

export const PREDIOS: Predio[] = dados as Predio[];
export const PREDIOS_INDEXAVEIS: Predio[] = PREDIOS.filter(predioIndexavel);

const PORSLUG = new Map(PREDIOS.map((p) => [p.slug, p]));

export function predioPorSlug(slug: string): Predio | undefined {
  return PORSLUG.get(slug);
}

export function prediosDoBairro(bairro: string): Predio[] {
  return PREDIOS.filter((p) => p.bairro === bairro).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

const normal = (s: string): string => ` ${semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;

/** O texto cita o prédio? (palavra inteira, sem acento). */
export function citaPredio(texto: string, p: Predio): boolean {
  const t = normal(texto);
  return p.termos.some((termo) => t.includes(normal(termo)));
}

/** Primeiro prédio do lote citado num texto (título/descrição do imóvel). */
export function predioNoTexto(texto: string, bairro?: string): Predio | undefined {
  const candidatos = bairro ? PREDIOS.filter((p) => p.bairro === bairro) : PREDIOS;
  return candidatos.find((p) => citaPredio(texto, p));
}

/** Imóveis publicados do prédio: mesmo bairro e nome do prédio no título do card. */
export function imoveisDoPredio(imoveis: ImovelCard[], p: Predio, slugBairroDe: (nome?: string) => string): ImovelCard[] {
  return imoveis.filter((i) => slugBairroDe(i.bairro) === p.bairro && citaPredio(i.titulo, p));
}

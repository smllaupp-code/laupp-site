// Consent Mode v2 do Google: padrão negado e leitura da escolha anterior. Funções puras (sem DOM), testáveis.

export type EstadoConsentimento = 'granted' | 'denied';

export interface SinaisConsentimento {
  ad_storage: EstadoConsentimento;
  ad_user_data: EstadoConsentimento;
  ad_personalization: EstadoConsentimento;
  analytics_storage: EstadoConsentimento;
}

/** Padrão ANTES de qualquer tag: tudo negado. */
export const CONSENTIMENTO_PADRAO: Readonly<SinaisConsentimento> = Object.freeze({
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
});

const estado = (aceito: boolean): EstadoConsentimento => (aceito ? 'granted' : 'denied');

/** Categorias aceitas → sinais do Google. "medicao" liga analytics_storage; "anuncios" liga os três sinais de anúncio. */
export function sinaisPorCategorias(aceitas: readonly string[]): SinaisConsentimento {
  const anuncios = aceitas.includes('anuncios');
  return {
    ad_storage: estado(anuncios),
    ad_user_data: estado(anuncios),
    ad_personalization: estado(anuncios),
    analytics_storage: estado(aceitas.includes('medicao')),
  };
}

/** Lê as categorias aceitas do cookie da biblioteca (JSON, com ou sem URL-encode). Qualquer defeito = nenhuma categoria (negado). */
export function categoriasDoCookie(valor: string | null | undefined): string[] {
  if (!valor) return [];
  try {
    const bruto = valor.startsWith('{') ? valor : decodeURIComponent(valor);
    const j: unknown = JSON.parse(bruto);
    const cats = j && typeof j === 'object' ? (j as { categories?: unknown }).categories : undefined;
    return Array.isArray(cats) ? cats.filter((c): c is string => typeof c === 'string') : [];
  } catch {
    return [];
  }
}

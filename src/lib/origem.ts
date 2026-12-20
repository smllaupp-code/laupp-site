// Origem da visita (UTM e ids de clique): validação e mapeamento para a origem do CRM. Funções puras, testáveis.
// A captura no navegador fica em public/js/site.js (sessionStorage); o servidor SEMPRE revalida aqui.

/** Origens que existem no CRM, grafia EXATA da tela (conferida pelo Imobdeal em 19/11/2026; valor fora da lista vira "Outro"). */
export type CanalCrm =
  | 'Facebook Ads' | 'Instagram Ads' | 'Google Ads'
  | 'Facebook Orgânico' | 'Instagram Orgânico' | 'Google Orgânico'
  | 'Google Meu Negócio' | 'Site/SEO';

/** Tamanho máximo de cada valor vindo da URL. */
export const MAX_VALOR_ORIGEM = 200;

/** Caracteres seguros: letras, números e _ . ~ : / + % | , @ = - e espaço. Tudo o mais é removido. */
const RE_INSEGURO = /[^\p{L}\p{N} _.~:/+%|,@=-]/gu;

/** Limpa um valor de origem: tira caracteres de controle e inseguros, apara e limita a 200 caracteres. */
export function limparValorOrigem(v: unknown, max: number = MAX_VALOR_ORIGEM): string {
  if (typeof v !== 'string') return '';
  return v.replace(RE_INSEGURO, '').trim().slice(0, max);
}

export interface OrigemMinima {
  utm_source?: string;
  utm_medium?: string;
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  fbclid?: string;
  referrer?: string;
}

const RE_INSTAGRAM = /(^|[^a-z])(instagram|ig)([^a-z]|$)/i;
const RE_FACEBOOK = /(^|[^a-z])(facebook|fb|meta|an|msg|messenger)([^a-z]|$)/i;
/** Mídia paga: todo anúncio da Laupp sai com utm_medium=paid (aceita também cpc, ppc, ads, display, pmax). */
const RE_MIDIA_PAGA = /^(paid|cpc|ppc|cpm|ads?|paidsocial|paid_social|social_paid|social-paid|paidsearch|display|pmax)/i;
/** Laudo 19/11 (A3): com fbclid, qualquer utm_medium que não seja orgânico conta como anúncio da Meta. */
const RE_MIDIA_ORGANICA = /^(organic|organico|social|bio|referral|perfil|stories?|post)$/i;
const RE_GMB = /^(gmb|gbp)$/i;
const RE_REF_INSTAGRAM = /(^|[.\/])instagram\.(com|android)/i;
const RE_REF_FACEBOOK = /(^|[.\/])(facebook\.com|fb\.me|com\.facebook\.)/i;
const RE_REF_GOOGLE = /(^|\.|\/)google\.[a-z.]+/i;

/**
 * Mapa final (Marketing + Imobdeal, 19/11/2026):
 * - utm_medium pago + utm_source facebook → Facebook Ads; instagram → Instagram Ads.
 * - gclid/gbraid/wbraid, ou utm_source google + pago → Google Ads.
 * - utm_source gmb/gbp → Google Meu Negócio.
 * - fbclid ou fonte social SEM mídia paga → Facebook Orgânico (Instagram Orgânico se fonte ou referrer for Instagram).
 * - referrer google.* sem id de clique → Google Orgânico.
 * - Sem nada disso → Site/SEO.
 */
export function canalOrigem(o: OrigemMinima): CanalCrm {
  const fonte = o.utm_source ?? '';
  const ref = o.referrer ?? '';
  const meio = (o.utm_medium ?? '').trim();
  const pago = RE_MIDIA_PAGA.test(meio) || (!!o.fbclid && !!meio && !RE_MIDIA_ORGANICA.test(meio));
  if (pago && RE_INSTAGRAM.test(fonte)) return 'Instagram Ads';
  if (pago && RE_FACEBOOK.test(fonte)) return 'Facebook Ads';
  if (pago && o.fbclid && !fonte) return RE_REF_INSTAGRAM.test(ref) ? 'Instagram Ads' : 'Facebook Ads';
  if (o.gclid || o.gbraid || o.wbraid) return 'Google Ads';
  if (pago && /google/i.test(fonte)) return 'Google Ads';
  if (RE_GMB.test(fonte.trim())) return 'Google Meu Negócio';
  if (RE_INSTAGRAM.test(fonte) || (!fonte && RE_REF_INSTAGRAM.test(ref))) return 'Instagram Orgânico';
  if (o.fbclid || RE_FACEBOOK.test(fonte) || (!fonte && RE_REF_FACEBOOK.test(ref))) return 'Facebook Orgânico';
  if (/google/i.test(fonte) || (!fonte && RE_REF_GOOGLE.test(ref))) return 'Google Orgânico';
  return 'Site/SEO';
}

/** Assistentes de IA que mandam visita (REV23, 04/12/2026). Reconhece pelo host do referrer ou pelo utm_source (o ChatGPT acrescenta utm_source=chatgpt.com). */
const ASSISTENTES_IA: ReadonlyArray<readonly [string, RegExp]> = [
  ['ChatGPT', /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$/i],
  ['Gemini', /(^|\.)gemini\.google\.com$/i],
  ['Claude', /(^|\.)claude\.ai$/i],
  ['Perplexity', /(^|\.)perplexity\.ai$/i],
  ['Copilot', /(^|\.)copilot\.microsoft\.com$/i],
];

/** Normaliza "https://chatgpt.com/x", "chatgpt.com" ou "ChatGPT" para o host em minúsculas (sem www). */
function hostDe(v: string): string {
  const t = v.trim().toLowerCase();
  if (!t) return '';
  try {
    return new URL(/^[a-z]+:\/\//.test(t) ? t : `https://${t}`).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** Nome do assistente de IA que trouxe a visita ('ChatGPT', 'Gemini', 'Claude', 'Perplexity', 'Copilot') ou undefined. Não muda o canal do CRM. */
export function origemIA(o: Pick<OrigemMinima, 'utm_source' | 'referrer'>): string | undefined {
  for (const bruto of [o.utm_source ?? '', o.referrer ?? '']) {
    const host = hostDe(bruto);
    if (!host) continue;
    for (const [nome, re] of ASSISTENTES_IA) if (re.test(host)) return nome;
  }
  return undefined;
}

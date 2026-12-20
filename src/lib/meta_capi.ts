// API de Conversões da Meta (09/11/2026, verificação do Marketing): o evento Lead também sai pelo SERVIDOR, com o MESMO
// event_id que o Pixel usou no navegador (a Meta junta os dois e conta uma vez só). Recupera o lead que o navegador perde
// (bloqueador, iPhone). Regras:
//   - só com consentimento "Anúncios" (cookie laupp_consentimento da vanilla-cookieconsent);
//   - NUNCA nome, telefone, e-mail ou endereço (o aviso de cookies promete isso): só IP, navegador, _fbp/_fbc, código do imóvel;
//   - sem META_CAPI_TOKEN (segredo do Pages, posto pelo Chaveiro) = desligado; falhar nunca derruba o lead.
import { config, segredo } from './config';

const VERSAO = 'v21.0';
const TIMEOUT_MS = 4000;

export interface LeadParaMeta {
  eventoId: string;
  urlPagina: string;
  ip: string;
  navegador: string;
  cookies: string;
  codigo?: number;
  contexto: string;
}

/** O visitante aceitou a categoria "anuncios" no aviso de cookies? (lido do cookie, no servidor) */
export function aceitouAnuncios(cookies: string): boolean {
  const m = /(?:^|;\s*)laupp_consentimento=([^;]+)/.exec(cookies);
  if (!m) return false;
  try {
    const v = JSON.parse(decodeURIComponent(m[1])) as { categories?: unknown };
    return Array.isArray(v.categories) && v.categories.includes('anuncios');
  } catch {
    return false;
  }
}

/** event_id aceito: o que o navegador gerou (uuid ou carimbo), sem nada estranho. */
export function eventoIdValido(bruto: unknown): string | undefined {
  return typeof bruto === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(bruto) ? bruto : undefined;
}

function lerCookie(cookies: string, nome: string): string | undefined {
  const m = new RegExp(`(?:^|;\\s*)${nome}=([^;]+)`).exec(cookies);
  return m ? decodeURIComponent(m[1]) : undefined;
}

/** Monta o corpo do evento (puro, testável). */
export function corpoEventoLead(l: LeadParaMeta, agoraSeg: number): Record<string, unknown> {
  const userData: Record<string, string> = {};
  if (l.ip && l.ip !== 'desconhecido') userData.client_ip_address = l.ip;
  if (l.navegador) userData.client_user_agent = l.navegador.slice(0, 400);
  const fbp = lerCookie(l.cookies, '_fbp');
  const fbc = lerCookie(l.cookies, '_fbc');
  if (fbp) userData.fbp = fbp;
  if (fbc) userData.fbc = fbc;
  const custom: Record<string, unknown> = { content_category: l.contexto.split(':')[0] || 'contato' };
  if (l.codigo !== undefined) custom.content_ids = [String(l.codigo)];
  return {
    data: [{ event_name: 'Lead', event_time: agoraSeg, event_id: l.eventoId, action_source: 'website', event_source_url: l.urlPagina, user_data: userData, custom_data: custom }],
  };
}

/** Envia o Lead à Meta. Devolve false (sem lançar) se desligado, sem consentimento ou com erro. */
export async function enviarLeadMeta(l: LeadParaMeta): Promise<boolean> {
  const token = segredo('META_CAPI_TOKEN');
  const pixel = config().metaPixelId;
  if (!token || !pixel || !aceitouAnuncios(l.cookies)) return false;
  const corpo = corpoEventoLead(l, Math.floor(Date.now() / 1000));
  const teste = segredo('META_CAPI_TEST_CODE');
  if (teste) corpo.test_event_code = teste;
  try {
    const r = await fetch(`https://graph.facebook.com/${VERSAO}/${encodeURIComponent(pixel)}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return r.ok;
  } catch {
    return false;
  }
}

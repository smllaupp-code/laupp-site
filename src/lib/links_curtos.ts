// Mini CRM de links curtos (laupp.com.br/w/<codigo>): regras puras, sem banco e sem Cloudflare (testável no Node).
// Destino só https://wa.me/<número> (lista branca). Pedido do Samuel 17/11/2026.

const ALFABETO = 'abcdefghjkmnpqrstuvwxyz23456789'; // sem i, l, o, 0, 1 (confundem)
export const TAM_CODIGO = 6;
export const MAX_ITENS_LOTE = 200;
const MAX_DESTINO = 2000;

export interface ItemLote {
  lead: string;
  opcao: 1 | 2 | 3;
  destino: string;
}

/** Devolve a URL normalizada se for exatamente https://wa.me/<10-15 dígitos>[?text=...]; senão null. */
export function destinoValido(bruto: unknown): string | null {
  if (typeof bruto !== 'string' || bruto.length === 0 || bruto.length > MAX_DESTINO) return null;
  let u: URL;
  try {
    u = new URL(bruto);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.hostname !== 'wa.me' || u.port !== '' || u.username !== '' || u.password !== '') return null;
  if (!/^\/\d{10,15}$/.test(u.pathname) || u.hash !== '') return null;
  return u.href;
}

export function gerarCodigo(): string {
  const limite = 256 - (256 % ALFABETO.length);
  let saida = '';
  while (saida.length < TAM_CODIGO) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    for (const b of bytes) {
      if (b < limite && saida.length < TAM_CODIGO) saida += ALFABETO[b % ALFABETO.length];
    }
  }
  return saida;
}

export function codigoValido(c: unknown): c is string {
  return typeof c === 'string' && new RegExp(`^[${ALFABETO}]{${TAM_CODIGO}}$`).test(c);
}

const PREVIA = /whatsapp|facebookexternalhit|facebot|telegrambot|slackbot|twitterbot|linkedinbot|discordbot|skypeuripreview|bot\b|crawl|spider|slurp|preview|monitor|uptime|curl|wget|python|headless|lighthouse|go-http|okhttp\/.*bot/i;

/** Pré-visualização de link ou robô: abre o link sem ser uma pessoa. Vazio também conta como robô. */
export function ehPrevia(ua: string | null | undefined): boolean {
  return !ua || PREVIA.test(ua);
}

export function aparelhoDe(ua: string | null | undefined): string {
  const s = ua ?? '';
  if (/iPhone|iPad|iPod/i.test(s)) return 'iPhone';
  if (/Android/i.test(s)) return 'Android';
  if (/Windows/i.test(s)) return 'Windows';
  if (/Macintosh|Mac OS X/i.test(s)) return 'Mac';
  if (/Linux/i.test(s)) return 'Linux';
  return 'Outro';
}

/** Compara "Bearer <token>" com o segredo em tempo constante. Segredo vazio nunca confere. */
export function tokenConfere(cabecalho: string | null, segredo: string): boolean {
  if (!segredo || !cabecalho?.startsWith('Bearer ')) return false;
  const a = new TextEncoder().encode(cabecalho.slice(7));
  const b = new TextEncoder().encode(segredo);
  let dif = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) dif |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return dif === 0;
}

export function validarLote(corpo: unknown): { erro?: string; parceira?: string; itens?: ItemLote[] } {
  if (!corpo || typeof corpo !== 'object') return { erro: 'corpo inválido' };
  const { parceira, itens } = corpo as { parceira?: unknown; itens?: unknown };
  if (typeof parceira !== 'string' || !/^[a-z0-9_-]{3,40}$/.test(parceira)) return { erro: 'parceira inválida (3 a 40: a-z, 0-9, _ e -)' };
  if (!Array.isArray(itens)) return { erro: 'itens deve ser uma lista' };
  if (itens.length > MAX_ITENS_LOTE) return { erro: `no máximo ${MAX_ITENS_LOTE} itens por envio` };
  const saida: ItemLote[] = [];
  for (const [i, it] of itens.entries()) {
    const { lead, opcao, destino } = (it ?? {}) as { lead?: unknown; opcao?: unknown; destino?: unknown };
    if (typeof lead !== 'string' || !/^[A-Za-z0-9_.:-]{1,80}$/.test(lead)) return { erro: `item ${i}: lead inválido` };
    if (opcao !== 1 && opcao !== 2 && opcao !== 3) return { erro: `item ${i}: opcao deve ser 1, 2 ou 3` };
    const d = destinoValido(destino);
    if (!d) return { erro: `item ${i}: destino precisa ser https://wa.me/<número>` };
    saida.push({ lead, opcao, destino: d });
  }
  return { parceira, itens: saida };
}

// ÁREA DO CLIENTE (onda 4, 06/11/2026): login sem senha por link mágico, favoritos sincronizados, buscas salvas, alertas,
// preferências de contato e exclusão (LGPD). Tudo no SERVIDOR: o navegador só guarda o cookie de sessão (HttpOnly, Secure,
// SameSite=Lax, aleatório); o e-mail nunca vai ao HTML inteiro (aparece mascarado).
// Armazenamento: KV "CLIENTE" quando o binding existir (produção/prévia com KV); sem ele, MEMÓRIA do isolate = modo
// DEMONSTRAÇÃO (some quando o isolate recicla). O token Cloudflare atual só tem permissão de Pages: criar o KV depende do
// Chaveiro (ver docs/AREA_CLIENTE_V5.md).
import { env as envWorkers } from 'cloudflare:workers';
import { config, segredo } from './config';
import { ORIGEM_CANONICA } from './seo';
import NAO_CONTATAR from './nao_contatar_hashes.json';

export const COOKIE = 'laupp_sessao';
const TOKEN_MIN = 15;
const SESSAO_DIAS = 30;
const LIMITE_POR_IP_HORA = 5;
const LIMITE_POR_EMAIL_HORA = 3;

interface Kv {
  get(k: string): Promise<string | null>;
  put(k: string, v: string, o?: { expirationTtl?: number }): Promise<void>;
  delete(k: string): Promise<void>;
}

const memoria = new Map<string, { v: string; ate: number }>();
const kvMemoria: Kv = {
  async get(k) {
    const x = memoria.get(k);
    if (!x) return null;
    if (x.ate && Date.now() > x.ate) {
      memoria.delete(k);
      return null;
    }
    return x.v;
  },
  async put(k, v, o) {
    memoria.set(k, { v, ate: o?.expirationTtl ? Date.now() + o.expirationTtl * 1000 : 0 });
  },
  async delete(k) {
    memoria.delete(k);
  },
};

// Sem KV: Cache API da borda (compartilhada pelos isolates do mesmo data center) e, sem ela, memória. Ambas = DEMONSTRAÇÃO.
function kvCache(): Kv | undefined {
  const c = (globalThis as { caches?: CacheStorage & { default?: Cache } }).caches?.default;
  if (!c) return undefined;
  const req = (k: string): Request => new Request(`https://laupp-cliente.cache/${encodeURIComponent(k)}`);
  return {
    async get(k) {
      const r = await c.match(req(k));
      return r ? r.text() : null;
    },
    async put(k, v, o) {
      await c.put(req(k), new Response(v, { headers: { 'Cache-Control': `max-age=${o?.expirationTtl ?? 30 * 86400}` } }));
    },
    async delete(k) {
      await c.delete(req(k));
    },
  };
}

function kv(): { kv: Kv; persistente: boolean } {
  const de = (globalThis as { __LAUPP_ENV?: Record<string, unknown> }).__LAUPP_ENV ?? {};
  const b = (de.CLIENTE ?? (envWorkers as Record<string, unknown>).CLIENTE) as Kv | undefined;
  if (b && typeof b.get === 'function') return { kv: b, persistente: true };
  return { kv: kvCache() ?? kvMemoria, persistente: false };
}
export const armazenamentoPersistente = (): boolean => kv().persistente;

const hex = (b: ArrayBuffer | Uint8Array): string => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const aleatorio = (n = 32): string => hex(crypto.getRandomValues(new Uint8Array(n)));
export async function sha256(t: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
}
export const normalizarEmail = (e: string): string => e.trim().toLowerCase();
export const emailValido = (e: string): boolean => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(e) && e.length <= 254;
export const mascarar = (e: string): string => e.replace(/^(.)(.*)(.@.*)$/, (_, a: string, m: string, f: string) => a + '*'.repeat(Math.min(6, m.length)) + f);

async function contar(chave: string, limite: number): Promise<boolean> {
  const { kv: k } = kv();
  const n = Number((await k.get(chave)) ?? '0') + 1;
  await k.put(chave, String(n), { expirationTtl: 3600 });
  return n <= limite;
}

export interface DadosCliente {
  email: string;
  criadoEm: string;
  favoritos: number[];
  buscas: { nome: string; url: string; criadaEm: string }[];
  alertas: { novo: boolean; precoReduzido: boolean };
  contato: { whatsapp: string; aceitaEmail: boolean; aceitaWhatsapp: boolean };
}

const chaveCliente = async (email: string): Promise<string> => `cli:${await sha256(normalizarEmail(email))}`;

export async function lerCliente(email: string): Promise<DadosCliente> {
  const { kv: k } = kv();
  const bruto = await k.get(await chaveCliente(email));
  const base: DadosCliente = { email: normalizarEmail(email), criadoEm: new Date().toISOString(), favoritos: [], buscas: [], alertas: { novo: true, precoReduzido: true }, contato: { whatsapp: '', aceitaEmail: true, aceitaWhatsapp: false } };
  return bruto ? { ...base, ...(JSON.parse(bruto) as Partial<DadosCliente>) } : base;
}

export async function gravarCliente(d: DadosCliente): Promise<void> {
  const { kv: k } = kv();
  await k.put(await chaveCliente(d.email), JSON.stringify(d));
}

export async function excluirCliente(email: string, sessao: string): Promise<void> {
  const { kv: k } = kv();
  await k.delete(await chaveCliente(email));
  await sair(sessao);
}

/** Pede o link mágico. Devolve o link SÓ no modo teste (prévia), para mostrar na tela em vez de enviar. */
export async function pedirLink(emailBruto: string, ip: string): Promise<{ ok: boolean; motivo?: string; linkTeste?: string }> {
  const email = normalizarEmail(emailBruto);
  if (!emailValido(email)) return { ok: false, motivo: 'E-mail inválido.' };
  if ((NAO_CONTATAR as string[]).includes(await sha256(email))) return { ok: true }; // LGPD: pediu para não ser contatado; resposta igual (não revela)
  if (!(await contar(`lim:ip:${await sha256(ip)}`, LIMITE_POR_IP_HORA)) || !(await contar(`lim:em:${await sha256(email)}`, LIMITE_POR_EMAIL_HORA))) return { ok: false, motivo: 'Muitos pedidos. Tente de novo em 1 hora.' };
  const token = aleatorio(32);
  const { kv: k } = kv();
  await k.put(`tok:${await sha256(token)}`, JSON.stringify({ email, ate: Date.now() + TOKEN_MIN * 60000 }), { expirationTtl: TOKEN_MIN * 60 });
  const link = `${config().ambiente === 'producao' ? ORIGEM_CANONICA : ''}/area-do-cliente/entrar?t=${token}`;
  const cfg = config();
  if (cfg.ambiente !== 'producao') return { ok: true, linkTeste: link }; // produção: nunca na tela, só por e-mail
  const chave = segredo('BREVO_API_KEY');
  if (!chave) return { ok: false, motivo: 'Envio de e-mail indisponível.' };
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': chave, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Samuel Laupp Imóveis', email: 'corretor.laupp@gmail.com' },
      to: [{ email }],
      subject: 'Seu link de acesso à área do cliente',
      textContent: `Olá! Para entrar na sua área do cliente do site do corretor Samuel Laupp, abra o link abaixo (vale por ${TOKEN_MIN} minutos e uma única vez):\n\n${link}\n\nSe não foi você, ignore este e-mail.`,
      tags: ['area-cliente-link'],
    }),
    signal: AbortSignal.timeout(8000),
  });
  return r.ok ? { ok: true } : { ok: false, motivo: 'Não foi possível enviar agora.' };
}

/** Consome o link (uso único) e cria a sessão. Devolve o id da sessão ou undefined. */
export async function entrarComToken(token: string): Promise<string | undefined> {
  if (!/^[0-9a-f]{64}$/.test(token)) return undefined;
  const { kv: k } = kv();
  const chave = `tok:${await sha256(token)}`;
  const bruto = await k.get(chave);
  if (!bruto) return undefined;
  await k.delete(chave); // uso único
  const t = JSON.parse(bruto) as { email: string; ate: number };
  if (Date.now() > t.ate) return undefined;
  const sessao = aleatorio(32);
  await k.put(`ses:${await sha256(sessao)}`, JSON.stringify({ email: t.email, criada: Date.now() }), { expirationTtl: SESSAO_DIAS * 86400 });
  const dados = await lerCliente(t.email);
  await gravarCliente(dados);
  return sessao;
}

export async function emailDaSessao(sessao: string | undefined): Promise<string | undefined> {
  if (!sessao || !/^[0-9a-f]{64}$/.test(sessao)) return undefined;
  const { kv: k } = kv();
  const bruto = await k.get(`ses:${await sha256(sessao)}`);
  return bruto ? (JSON.parse(bruto) as { email: string }).email : undefined;
}

export async function sair(sessao: string | undefined): Promise<void> {
  if (!sessao) return;
  await kv().kv.delete(`ses:${await sha256(sessao)}`);
}

export const cookieSessao = (valor: string, maxAge = SESSAO_DIAS * 86400): string => `${COOKIE}=${valor}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

/** CSRF: POST só aceito da própria origem (cookie SameSite=Lax + checagem de Origin/Referer). */
export function origemValida(req: Request): boolean {
  const host = new URL(req.url).host;
  const o = req.headers.get('origin') ?? req.headers.get('referer') ?? '';
  try {
    return new URL(o).host === host;
  } catch {
    return false;
  }
}

/** Busca salva: só caminhos internos de lista (sem domínio de fora). */
export function urlBuscaValida(u: string): string | undefined {
  try {
    const x = new URL(u, 'https://laupp.com.br');
    if (x.host !== 'laupp.com.br' && !x.host.endsWith('.pages.dev')) return undefined;
    if (!/^\/(imoveis|bairro)(\/|$)/.test(x.pathname)) return undefined;
    return (x.pathname + x.search).slice(0, 300);
  } catch {
    return undefined;
  }
}

// GET /api/cep?c=11700000 — descobre o bairro pelo CEP para o fluxo "Venda seu imóvel" (feito pela sessão Laupp_Core · 20/12/2026).
// O navegador não fala com terceiros (CSP connect-src 'self'): o servidor consulta o ViaCEP, devolve só bairro/cidade/UF
// e nunca guarda nem repassa o CEP. Sem chave, sem custo. Falha = {ok:false}: o fluxo segue pelo bairro digitado.
import type { APIRoute } from 'astro';

export const prerender = false;

const JANELA_MS = 60 * 1000;
const MAX_POR_JANELA = 12;
const consultas = new Map<string, number[]>();

function excedeu(ip: string): boolean {
  const agora = Date.now();
  const recentes = (consultas.get(ip) ?? []).filter((t) => agora - t < JANELA_MS);
  consultas.set(ip, [...recentes, agora]);
  if (consultas.size > 5000) consultas.clear();
  return recentes.length >= MAX_POR_JANELA;
}

const json = (corpo: unknown, status = 200): Response =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export const GET: APIRoute = async ({ url, request, clientAddress }) => {
  const cep = (url.searchParams.get('c') ?? '').replace(/\D/g, '');
  if (cep.length !== 8) return json({ ok: false }, 400);
  const ip = request.headers.get('cf-connecting-ip') ?? clientAddress ?? 'desconhecido';
  if (excedeu(ip)) return json({ ok: false }, 429);
  try {
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(3500), headers: { Accept: 'application/json' } });
    if (!r.ok) return json({ ok: false });
    const d = (await r.json()) as { erro?: unknown; bairro?: string; localidade?: string; uf?: string };
    if (d.erro) return json({ ok: false });
    const limpo = (v: unknown): string => (typeof v === 'string' ? v.replace(/[<>"]/g, '').slice(0, 80) : '');
    return json({ ok: true, bairro: limpo(d.bairro), cidade: limpo(d.localidade), uf: limpo(d.uf) });
  } catch {
    return json({ ok: false });
  }
};

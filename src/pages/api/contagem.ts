// GET /api/contagem?{mesmos filtros da lista} → { total } (botão "Ver N imóveis" ao vivo, A5).
// Usa a MESMA leitura em cache do /portal (120 s) que a lista: nenhuma chamada extra ao ImobDeal.
// A resposta tem só um número: nada de campo de imóvel (privacidade).
import type { APIRoute } from 'astro';
import { obterPortal } from '../../lib/dados';
import { aplicarFiltros, lerFiltros } from '../../lib/filtros';
import { aplicarFrase } from '../../lib/busca_frase';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const cabecalhos = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=30', 'X-Robots-Tag': 'noindex' };
  try {
    const portal = await obterPortal();
    const total = aplicarFiltros(portal.imoveis, { ...aplicarFrase(lerFiltros(url.searchParams)).filtros, pagina: 1 }).length;
    return new Response(JSON.stringify({ total }), { headers: cabecalhos });
  } catch {
    return new Response(JSON.stringify({ total: null }), { status: 503, headers: { ...cabecalhos, 'Cache-Control': 'no-store' } });
  }
};

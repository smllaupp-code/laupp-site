// GET /api/indexnow — verifica a carteira e avisa o IndexNow do que mudou (só produção; idempotente, no máximo 1 envio a cada
// 10 min). Chamado pelo sitemap de imóveis (quando o buscador lê) e pode ser chamado por um agendamento (Cron), com o OK do Samuel.
import type { APIRoute } from 'astro';
import { obterPortal } from '../../lib/dados';
import { avisarIndexNow } from '../../lib/indexnow';

export const prerender = false;

export const GET: APIRoute = async () => {
  const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  try {
    return new Response(JSON.stringify(await avisarIndexNow(await obterPortal())), { headers: h });
  } catch {
    return new Response(JSON.stringify({ enviado: 0, motivo: 'erro' }), { status: 503, headers: h });
  }
};

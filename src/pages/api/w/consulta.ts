// GET /api/w/consulta?dias=30&parceira=&lead= (Bearer LINKS_TOKEN): cliques por parceira, por lead e por dia. Só leitura.
import type { APIRoute } from 'astro';
import { tokenConfere } from '../../../lib/links_curtos';
import { consultar } from '../../../lib/links_dados';
import { bancoLinks, tokenLinks } from '../../../lib/links_env';

export const prerender = false;
const H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
const json = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: H });

export const GET: APIRoute = async ({ request, url }) => {
  if (!tokenConfere(request.headers.get('authorization'), tokenLinks())) return json(401, { erro: 'não autorizado' });
  const db = bancoLinks();
  if (!db) return json(503, { erro: 'banco não configurado' });
  const dias = Math.min(Math.max(Number(url.searchParams.get('dias') ?? 30) || 30, 1), 366);
  const parceira = url.searchParams.get('parceira') ?? undefined;
  const lead = url.searchParams.get('lead') ?? undefined;
  if ((parceira && !/^[a-z0-9_-]{3,40}$/.test(parceira)) || (lead && !/^[A-Za-z0-9_.:-]{1,80}$/.test(lead))) return json(400, { erro: 'filtro inválido' });
  try {
    return json(200, await consultar(db, { dias, agora: new Date().toISOString(), parceira, lead }));
  } catch {
    return json(500, { erro: 'falha na consulta' });
  }
};

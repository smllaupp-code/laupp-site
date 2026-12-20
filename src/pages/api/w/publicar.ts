// POST /api/w/publicar (Bearer LINKS_TOKEN) {parceira, itens:[{lead, opcao 1-3, destino https://wa.me/...}]}
// → {links:[{lead, opcao, codigo, url}]}. Idempotente: repetir devolve o mesmo código. Cada parceira tem códigos próprios.
import type { APIRoute } from 'astro';
import { tokenConfere, validarLote } from '../../../lib/links_curtos';
import { publicarLote, purgarAntigos } from '../../../lib/links_dados';
import { bancoLinks, tokenLinks } from '../../../lib/links_env';

export const prerender = false;
const H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
const json = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: H });

export const POST: APIRoute = async ({ request, url }) => {
  if (!tokenConfere(request.headers.get('authorization'), tokenLinks())) return json(401, { erro: 'não autorizado' });
  const db = bancoLinks();
  if (!db) return json(503, { erro: 'banco não configurado' });
  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch {
    return json(400, { erro: 'JSON inválido' });
  }
  const v = validarLote(corpo);
  if (v.erro || !v.parceira || !v.itens) return json(400, { erro: v.erro });
  try {
    const agora = new Date().toISOString();
    const links = await publicarLote(db, v.parceira, v.itens, agora);
    await purgarAntigos(db, agora).catch(() => 0);
    return json(200, { parceira: v.parceira, links: links.map((l) => ({ lead: l.lead, opcao: l.opcao, codigo: l.codigo, url: `${url.origin}/w/${l.codigo}` })) });
  } catch {
    return json(500, { erro: 'falha ao publicar' });
  }
};

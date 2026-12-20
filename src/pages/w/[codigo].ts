// GET /w/<codigo> → 302 para https://wa.me/... e registra o clique (mini CRM de links curtos, Samuel 17/11/2026).
// Prévia de link (WhatsApp, Facebook, robôs) abre, mas fica marcada como robô e não conta como clique de pessoa.
import type { APIRoute } from 'astro';
import { aparelhoDe, codigoValido, destinoValido, ehPrevia } from '../../lib/links_curtos';
import { buscarPorCodigo, registrarClique } from '../../lib/links_dados';
import { bancoLinks } from '../../lib/links_env';

export const prerender = false;
const SEM_CACHE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' };
const naoAchou = () => new Response('Link não encontrado.', { status: 404, headers: { ...SEM_CACHE, 'Content-Type': 'text/plain; charset=utf-8' } });

export const GET: APIRoute = async ({ params, request }) => {
  const codigo = (params.codigo ?? '').toLowerCase();
  const db = bancoLinks();
  if (!db || !codigoValido(codigo)) return naoAchou();
  try {
    const link = await buscarPorCodigo(db, codigo);
    const destino = link ? destinoValido(link.destino) : null;
    if (!link || !destino) return naoAchou();
    const ua = request.headers.get('user-agent');
    const cf = (request as Request & { cf?: { city?: string; asOrganization?: string } }).cf ?? {};
    try {
      await registrarClique(db, {
        linkId: link.id,
        ts: new Date().toISOString(),
        ip: request.headers.get('cf-connecting-ip'),
        navegador: ua,
        aparelho: aparelhoDe(ua),
        cidade: cf.city ?? null,
        operadora: cf.asOrganization ?? null,
        robo: ehPrevia(ua) ? 1 : 0,
      });
    } catch {
      /* o registro nunca impede o cliente de chegar ao WhatsApp */
    }
    return new Response(null, { status: 302, headers: { ...SEM_CACHE, Location: destino } });
  } catch {
    return new Response('Tente de novo em instantes.', { status: 503, headers: { ...SEM_CACHE, 'Retry-After': '30', 'Content-Type': 'text/plain; charset=utf-8' } });
  }
};

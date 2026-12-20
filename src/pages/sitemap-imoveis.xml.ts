// /sitemap-imoveis.xml — filho do índice. Todas as fotos e lastmod real vêm do detalhe JÁ EM CACHE (sem N+1). Ver lib/sitemaps.ts.
import type { APIRoute } from 'astro';
import type { ImovelDetalhe } from '../lib/modelo';
import { detalheEmCache, obterPortal } from '../lib/dados';
import { sitemapImoveis } from '../lib/sitemaps';
import { respostaXml } from '../lib/sitemap_resposta';
import { avisarIndexNow } from '../lib/indexnow';

export const prerender = false;
export const GET: APIRoute = async () =>
  respostaXml(async (portal) => {
    const detalhes = new Map<string, ImovelDetalhe>();
    for (const card of portal.imoveis) {
      const d = await detalheEmCache(card); // só cache: memória ou última cópia boa da borda
      if (d) detalhes.set(card.id, d);
    }
    try {
      await avisarIndexNow(portal); // IndexNow: entrou, saiu ou mudou de preço (só produção, no máx. 1 envio / 10 min)
    } catch {
      /* nunca derruba o sitemap */
    }
    return sitemapImoveis(portal, detalhes);
  }, obterPortal);

// /sitemap.xml = ÍNDICE (aponta para os filhos). Ver lib/sitemaps.ts.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { obterPortal } from '../lib/dados';
import { sitemapIndice } from '../lib/sitemaps';
import { respostaXml } from '../lib/sitemap_resposta';

export const prerender = false;
export const GET: APIRoute = async () => {
  const posts = (await getCollection('blog')).map((p) => ({ id: p.id, atualizado: p.data.atualizado }));
  return respostaXml((portal) => sitemapIndice(portal, posts), obterPortal);
};

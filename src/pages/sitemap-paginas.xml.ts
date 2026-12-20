// /sitemap-paginas.xml — filho do índice. Ver lib/sitemaps.ts.
import type { APIRoute } from 'astro';
import { obterPortal } from '../lib/dados';
import { sitemapPaginas } from '../lib/sitemaps';
import { respostaXml } from '../lib/sitemap_resposta';

export const prerender = false;
export const GET: APIRoute = async () => respostaXml(sitemapPaginas, obterPortal);

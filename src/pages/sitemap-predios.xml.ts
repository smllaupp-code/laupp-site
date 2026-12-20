// /sitemap-predios.xml — páginas de prédio (lote 1, lib/predios.json).
import type { APIRoute } from 'astro';
import { sitemapPredios } from '../lib/sitemaps';
import { respostaXmlFixa } from '../lib/sitemap_resposta';

export const prerender = false;
export const GET: APIRoute = () => respostaXmlFixa(sitemapPredios());

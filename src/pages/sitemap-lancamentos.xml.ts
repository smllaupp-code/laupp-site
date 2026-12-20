import type { APIRoute } from 'astro';
import { LANCS } from '../lib/lanc';
import { carregarGruposCrm } from '../lib/lanc_crm';
import { sitemapLancamentos } from '../lib/lanc_sitemap';
import { respostaXmlFixa } from '../lib/sitemap_resposta';

export const prerender = false;
// 20/11/2026: fonte combinada (CRM substitui fixo), a mesma da lista /lancamentos.
export const GET: APIRoute = async () => respostaXmlFixa(sitemapLancamentos(await carregarGruposCrm(LANCS)));

// /sitemap-{tipos|quartos|precos|caracteristicas|bairro-colecoes}.xml: filhos do índice gerados da mesma leitura do /portal.
import type { APIRoute } from 'astro';
import { obterPortal } from '../lib/dados';
import { PARTES_COLECOES, sitemapBairroColecoes, sitemapColecoes, type ParteColecao } from '../lib/sitemaps';
import { respostaXml } from '../lib/sitemap_resposta';

export const prerender = false;
export const GET: APIRoute = async ({ params }) => {
  const parte = params.parte ?? '';
  if (parte === 'bairro-colecoes') return respostaXml(sitemapBairroColecoes, obterPortal);
  if ((PARTES_COLECOES as readonly string[]).includes(parte)) return respostaXml((p) => sitemapColecoes(p, parte as ParteColecao), obterPortal);
  return new Response('Não encontrado', { status: 404 });
};

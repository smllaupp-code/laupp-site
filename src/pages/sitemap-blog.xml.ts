// /sitemap-blog.xml — /blog e cada post, com lastmod = data "atualizado" do arquivo Markdown.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { sitemapBlog } from '../lib/sitemaps';
import { respostaXmlFixa } from '../lib/sitemap_resposta';

export const prerender = false;
export const GET: APIRoute = async () => respostaXmlFixa(sitemapBlog((await getCollection('blog')).map((p) => ({ id: p.id, atualizado: p.data.atualizado }))));

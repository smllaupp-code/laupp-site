// Sitemaps gerados da MESMA leitura do /portal (sem chamar a API do detalhe). Índice + filhos (requisito 23):
//   /sitemap.xml (índice) → páginas, bairros, imóveis, prédios, blog
// lastmod REAL: imóvel = updatedAt do detalhe JÁ EM CACHE (sem chamada nova) ou, sem cache, a data de cadastro;
// post = data "atualizado" do arquivo; páginas fixas sem lastmod (nunca "hoje" falso).
// Só entra o que é indexável: bairro sem imóvel e com menos de 300 palavras próprias fica de fora (B3).
import type { Portal } from './modelo';
import { bairros, urlImovel } from './dados';
import { BAIRROS_FIXOS, bairroIndexavel } from './bairros';
import { PREDIOS_INDEXAVEIS } from './predios';
import type { ImovelDetalhe } from './modelo';
import { COLECOES, canonicaDaColecao, colecoesUnicasDoBairro } from './colecoes';
import { aplicarFiltros, lerFiltros } from './filtros';
import { escaparXml } from './formatar';
import { imagemLargura } from './apoio';
import { ORIGEM_CANONICA } from './seo';
import { ultimaTabelaLanc } from './lanc_sitemap';
import { vendaVisivel } from './config';

const CABECALHO = '<?xml version="1.0" encoding="UTF-8"?>';
const data = (iso?: string): string => (iso ? `<lastmod>${iso.slice(0, 10)}</lastmod>` : '');
const maisRecente = (datas: (string | undefined)[]): string | undefined => datas.filter((d): d is string => !!d).sort().reverse()[0];

export interface PostSitemap {
  id: string;
  atualizado: Date;
}

/** Partes do índice (cada uma é um arquivo): tipos de página como no Arthur (quartos, preços, características) e mais. */
export const PARTES_COLECOES = ['tipos', 'quartos', 'precos', 'caracteristicas'] as const;
export type ParteColecao = (typeof PARTES_COLECOES)[number];

export function sitemapIndice(portal: Portal, posts: PostSitemap[] = []): string {
  const ultimo = maisRecente(portal.imoveis.map((i) => i.criadoEm));
  const ultimoPost = maisRecente(posts.map((p) => p.atualizado.toISOString()));
  const filhos: [string, string | undefined][] = [
    ['sitemap-lancamentos.xml', ultimaTabelaLanc()],
    ['sitemap-paginas.xml', ultimo],
    ...PARTES_COLECOES.map((g): [string, string | undefined] => [`sitemap-${g}.xml`, ultimo]),
    ['sitemap-bairros.xml', ultimo],
    ['sitemap-bairro-colecoes.xml', ultimo],
    ['sitemap-imoveis.xml', ultimo],
    ['sitemap-predios.xml', ultimo],
    ['sitemap-blog.xml', ultimoPost],
  ];
  return [
    CABECALHO,
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...filhos.map(([f, d]) => `  <sitemap><loc>${ORIGEM_CANONICA}/${f}</loc>${data(d)}</sitemap>`),
    '</sitemapindex>',
    '',
  ].join('\n');
}

function urlset(linhas: string[], imagens = false): string {
  return [
    CABECALHO,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${imagens ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : ''}>`,
    ...linhas,
    '</urlset>',
    '',
  ].join('\n');
}

export function sitemapPaginas(portal: Portal): string {
  const ultimo = maisRecente(portal.imoveis.map((i) => i.criadoEm));
  const linhas = [
    `  <url><loc>${ORIGEM_CANONICA}/</loc>${data(ultimo)}</url>`,
    `  <url><loc>${ORIGEM_CANONICA}/imoveis</loc>${data(ultimo)}</url>`,
  ];
  for (const p of ['/sobre', '/contato', '/anunciar', '/anuncie-seu-imovel', '/bairros', '/simulador-de-financiamento', '/predios', '/mapa-de-praia-grande', '/dados-praia-grande', ...(vendaVisivel() ? ['/vender-imovel-praia-grande'] : [])]) linhas.push(`  <url><loc>${ORIGEM_CANONICA}${p}</loc></url>`);
  return urlset(linhas);
}

/** Coleções de intenção por grupo (tipos, quartos, preços, características). Só entra com `minimo` imóveis (página fina não vai ao sitemap). */
export function sitemapColecoes(portal: Portal, grupo: ParteColecao): string {
  const linhas: string[] = [];
  for (const c of COLECOES.filter((x) => x.grupo === grupo)) {
    const itens = aplicarFiltros(portal.imoveis, { ...lerFiltros(new URLSearchParams()), ...c.filtro });
    if (itens.length < (c.minimo ?? 1) || canonicaDaColecao(c, portal.imoveis)) continue; // auditoria 09/11 (P): duplicata fora
    linhas.push(`  <url><loc>${ORIGEM_CANONICA}/imoveis/${c.slug}</loc>${data(maisRecente(itens.map((i) => i.criadoEm)))}</url>`);
  }
  return urlset(linhas);
}

export function sitemapBairros(portal: Portal): string {
  const comImovel = bairros(portal);
  const slugs = new Set([...comImovel.map((b) => b.slug), ...BAIRROS_FIXOS.filter((b) => bairroIndexavel(b, 0)).map((b) => b.slug)]);
  const linhas = [...slugs].sort().map((slug) => {
    const b = comImovel.find((x) => x.slug === slug);
    const ultimo = b ? maisRecente(portal.imoveis.filter((i) => b.ids.includes(i.id)).map((i) => i.criadoEm)) : undefined;
    return `  <url><loc>${escaparXml(`${ORIGEM_CANONICA}/bairro/${slug}`)}</loc>${data(ultimo)}</url>`;
  });
  return urlset(linhas);
}

/** Bairro × coleção (tipo, quartos, preço, negócio, características): só com 3+ imóveis dentro do bairro (o mesmo limite da página). */
export function sitemapBairroColecoes(portal: Portal): string {
  const linhas: string[] = [];
  for (const b of bairros(portal)) {
    const doBairro = portal.imoveis.filter((i) => b.ids.includes(i.id));
    for (const { colecao } of colecoesUnicasDoBairro(doBairro, b.slug)) {
      const ultimo = maisRecente(aplicarFiltros(doBairro, { ...lerFiltros(new URLSearchParams()), ...colecao.filtro }).map((i) => i.criadoEm));
      linhas.push(`  <url><loc>${escaparXml(`${ORIGEM_CANONICA}/bairro/${b.slug}/${colecao.slug}`)}</loc>${data(ultimo)}</url>`);
    }
  }
  return urlset(linhas);
}

const MAX_FOTOS_SITEMAP = 10;

/**
 * Imóveis com TODAS as fotos (até 10, com título) e lastmod real (B7/B10). `detalhes` vem só do cache (dados.ts →
 * detalheEmCache): imóvel sem detalhe em cache entra com a capa e a data de cadastro. Nunca chama a API aqui.
 */
export function sitemapImoveis(portal: Portal, detalhes: Map<string, ImovelDetalhe> = new Map()): string {
  const linhas = portal.imoveis.map((i) => {
    const det = detalhes.get(i.id);
    const fotos = (det?.fotos.length ? det.fotos : i.fotos?.length ? i.fotos : i.foto ? [i.foto] : []).slice(0, MAX_FOTOS_SITEMAP);
    const titulo = escaparXml(`${i.titulo}${i.bairro && !i.titulo.includes(i.bairro) ? `, ${i.bairro}` : ''}`);
    const imgs = fotos
      .map((f, n) => `<image:image><image:loc>${escaparXml(imagemLargura(f, 1200))}</image:loc><image:title>${titulo}${n ? ` — foto ${n + 1}` : ''}</image:title></image:image>`)
      .join('');
    const lastmod = maisRecente([i.criadoEm, det?.atualizadoEm]);
    return `  <url><loc>${escaparXml(`${ORIGEM_CANONICA}${urlImovel(i)}`)}</loc>${data(lastmod)}${imgs}</url>`;
  });
  return urlset(linhas, true);
}

/** Prédios: só os indexáveis (hotsite ou 3+ fatos); lastmod = data real de alteração gravada em predios.json. */
export function sitemapPredios(): string {
  const linhas = PREDIOS_INDEXAVEIS.map((p) => `  <url><loc>${ORIGEM_CANONICA}/predio/${p.slug}</loc>${data(p.atualizado)}</url>`);
  return urlset(linhas);
}

export function sitemapBlog(posts: PostSitemap[]): string {
  const linhas = [
    `  <url><loc>${ORIGEM_CANONICA}/blog</loc>${data(maisRecente(posts.map((p) => p.atualizado.toISOString())))}</url>`,
    ...posts.map((p) => `  <url><loc>${ORIGEM_CANONICA}/blog/${p.id}</loc>${data(p.atualizado.toISOString())}</url>`),
  ];
  return urlset(linhas);
}

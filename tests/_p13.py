import os, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')

# ---------- colecoes.ts: coleções de características geradas da API Vitrine + tipo de agrupamento para os sitemaps
p = 'lib/colecoes.ts'
s = open(p, encoding='utf8').read()
s = s.replace("import { aplicarFiltros, lerFiltros } from './filtros';", "import { aplicarFiltros, lerFiltros } from './filtros';\nimport { CATALOGO_CARACS } from './vitrine';", 1)
s = s.replace("  texto: string;\n}", "  texto: string;\n  /** Mínimo de imóveis para a página ser indexável e entrar no sitemap (padrão 1). As geradas pedem 2: página fina não indexa. */\n  minimo?: number;\n  /** Grupo do sitemap (Arthur separa quartos, preços e características). */\n  grupo?: 'tipos' | 'quartos' | 'precos' | 'caracteristicas';\n}", 1)
s = s.replace("export const COLECOES: Colecao[] = [", "const FIXAS: Colecao[] = [", 1)
a = s.index("export function colecaoPorSlug")
gerar = '''// Coleções por característica (v5): uma página por característica que existe na API Vitrine (piscina, varanda gourmet,
// mobiliado, lazer completo...). Texto sem inventar: só o que a característica significa e o que aparece na ficha.
const JA_TEM = new Set(['frente-mar', 'vista-mar']);
const ROTULO_MINUSCULO = (r: string): string => r.charAt(0).toLowerCase() + r.slice(1);
const GERADAS: Colecao[] = [
  ...CATALOGO_CARACS.filter((c) => !JA_TEM.has(c.chave) && !c.chave.startsWith('aceita-') && !['predio-novo'].includes(c.chave)).map((c) => ({
    slug: c.chave,
    filtro: { caract: c.chave } as Partial<Filtros>,
    h1: `Imóveis com ${ROTULO_MINUSCULO(c.rotulo)} em Praia Grande`,
    titulo: `Imóveis com ${ROTULO_MINUSCULO(c.rotulo)} em Praia Grande | Samuel Laupp`,
    descricao: `Imóveis com ${ROTULO_MINUSCULO(c.rotulo)} em Praia Grande/SP, com fotos reais, preço, condomínio e IPTU. Escolhidos um a um pelo corretor Samuel Laupp, CRECI-SP 200890-F.`,
    texto: `Imóveis conferidos pelo corretor em que a característica "${ROTULO_MINUSCULO(c.rotulo)}" consta na ficha. Fotos reais, preço, condomínio e IPTU em cada anúncio.`,
    minimo: 2,
    grupo: 'caracteristicas' as const,
  })),
  { slug: 'aceita-permuta', filtro: { caract: 'permuta' }, h1: 'Imóveis que aceitam permuta em Praia Grande', titulo: 'Imóveis que aceitam permuta em Praia Grande | Laupp', descricao: 'Imóveis em Praia Grande/SP que aceitam permuta como parte do pagamento, com fotos reais e preço. Fale com o corretor Samuel Laupp, CRECI-SP 200890-F.', texto: 'Imóveis cujo proprietário aceita avaliar permuta. As condições são combinadas com o corretor.', minimo: 2, grupo: 'caracteristicas' },
  { slug: 'aceita-financiamento', filtro: { caract: 'financiamento' }, h1: 'Imóveis que aceitam financiamento em Praia Grande', titulo: 'Imóveis que aceitam financiamento em Praia Grande | Laupp', descricao: 'Imóveis em Praia Grande/SP que aceitam financiamento bancário, com fotos reais, preço, condomínio e IPTU. Atendimento direto do corretor Samuel Laupp.', texto: 'Imóveis que aceitam financiamento bancário. O corretor ajuda com simulação, documentos e uso do FGTS.', minimo: 2, grupo: 'caracteristicas' },
];

const GRUPO_FIXAS: Record<string, Colecao['grupo']> = {
  'frente-mar': 'caracteristicas', 'vista-mar': 'caracteristicas', apartamento: 'tipos', kitnet: 'tipos', aluguel: 'tipos',
  '1-quarto': 'quartos', '2-quartos': 'quartos', '3-quartos': 'quartos', 'ate-400-mil': 'precos', '400-a-600-mil': 'precos',
};
export const COLECOES: Colecao[] = [...FIXAS.map((c) => ({ ...c, grupo: GRUPO_FIXAS[c.slug] ?? 'tipos' })), ...GERADAS];

'''
s = s[:a] + gerar + s[a:]
open(p, 'w', encoding='utf8').write(s)

# ---------- PaginaLista: coleção gerada com poucos imóveis = noindex
p = 'components/PaginaLista.astro'
s = open(p, encoding='utf8').read()
s = s.replace("noindex={!canonico || noindexForcado || (!!colecao && resultado.total === 0)}", "noindex={!canonico || noindexForcado || (!!colecao && resultado.total < (colecao.minimo ?? 1))}", 1)
open(p, 'w', encoding='utf8').write(s)

# ---------- sitemaps.ts: filhos por tipo
p = 'lib/sitemaps.ts'
s = open(p, encoding='utf8').read()
a = s.index('export function sitemapIndice')
b = s.index('function urlset')
novo_indice = '''/** Partes do índice (cada uma é um arquivo): tipos de página como no Arthur (quartos, preços, características) e mais. */
export const PARTES_COLECOES = ['tipos', 'quartos', 'precos', 'caracteristicas'] as const;
export type ParteColecao = (typeof PARTES_COLECOES)[number];

export function sitemapIndice(portal: Portal, posts: PostSitemap[] = []): string {
  const ultimo = maisRecente(portal.imoveis.map((i) => i.criadoEm));
  const ultimoPost = maisRecente(posts.map((p) => p.atualizado.toISOString()));
  const filhos: [string, string | undefined][] = [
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
  ].join('\\n');
}

'''
s = s[:a] + novo_indice + s[b:]
# páginas fixas: só as fixas (coleções saem para os filhos por tipo)
a = s.index('export function sitemapPaginas')
b = s.index('export function sitemapBairros')
s = s[:a] + '''export function sitemapPaginas(portal: Portal): string {
  const ultimo = maisRecente(portal.imoveis.map((i) => i.criadoEm));
  const linhas = [
    `  <url><loc>${ORIGEM_CANONICA}/</loc>${data(ultimo)}</url>`,
    `  <url><loc>${ORIGEM_CANONICA}/imoveis</loc>${data(ultimo)}</url>`,
  ];
  for (const p of ['/sobre', '/contato', '/anunciar', '/predios']) linhas.push(`  <url><loc>${ORIGEM_CANONICA}${p}</loc></url>`);
  return urlset(linhas);
}

/** Coleções de intenção por grupo (tipos, quartos, preços, características). Só entra com `minimo` imóveis (página fina não vai ao sitemap). */
export function sitemapColecoes(portal: Portal, grupo: ParteColecao): string {
  const linhas: string[] = [];
  for (const c of COLECOES.filter((x) => x.grupo === grupo)) {
    const itens = aplicarFiltros(portal.imoveis, { ...lerFiltros(new URLSearchParams()), ...c.filtro });
    if (itens.length < (c.minimo ?? 1)) continue;
    linhas.push(`  <url><loc>${ORIGEM_CANONICA}/imoveis/${c.slug}</loc>${data(maisRecente(itens.map((i) => i.criadoEm)))}</url>`);
  }
  return urlset(linhas);
}

''' + s[b:]
# bairros: só as páginas de bairro; bairro × coleção em arquivo próprio
a = s.index("  // P12: bairro × coleção só com 3+ imóveis")
b = s.index("  return urlset(linhas);\n}", a)
bloco = s[a:b]
s = s[:a] + s[b:]
s = s.replace('const MAX_FOTOS_SITEMAP = 10;', '''/** Bairro × coleção (tipo, quartos, preço, negócio, características): só com 3+ imóveis dentro do bairro (o mesmo limite da página). */
export function sitemapBairroColecoes(portal: Portal): string {
  const linhas: string[] = [];
  for (const b of bairros(portal)) {
    const doBairro = portal.imoveis.filter((i) => b.ids.includes(i.id));
    for (const { colecao } of colecoesDoBairro(doBairro, 3)) {
      const ultimo = maisRecente(aplicarFiltros(doBairro, { ...lerFiltros(new URLSearchParams()), ...colecao.filtro }).map((i) => i.criadoEm));
      linhas.push(`  <url><loc>${escaparXml(`${ORIGEM_CANONICA}/bairro/${b.slug}/${colecao.slug}`)}</loc>${data(ultimo)}</url>`);
    }
  }
  return urlset(linhas);
}

const MAX_FOTOS_SITEMAP = 10;''', 1)
open(p, 'w', encoding='utf8').write(s)

# ---------- rota dinâmica dos novos filhos
open('pages/sitemap-[parte].xml.ts', 'w', encoding='utf8').write('''// /sitemap-{tipos|quartos|precos|caracteristicas|bairro-colecoes}.xml: filhos do índice gerados da mesma leitura do /portal.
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
''')

# ---------- robots: um Sitemap por filho
p = 'pages/robots.txt.ts'
s = open(p, encoding='utf8').read()
s = s.replace("      `Sitemap: ${ORIGEM_CANONICA}/sitemap.xml`,\n", "      `Sitemap: ${ORIGEM_CANONICA}/sitemap.xml`,\n      ...['paginas', 'tipos', 'quartos', 'precos', 'caracteristicas', 'bairros', 'bairro-colecoes', 'imoveis', 'predios', 'blog'].map((f) => `Sitemap: ${ORIGEM_CANONICA}/sitemap-${f}.xml`),\n", 1)
open(p, 'w', encoding='utf8').write(s)

# ---------- hreflang
p = 'layouts/Base.astro'
s = open(p, encoding='utf8').read()
s = s.replace("    {urlCanonica && <link rel=\"canonical\" href={urlCanonica} />}", "    {urlCanonica && <link rel=\"canonical\" href={urlCanonica} />}\n    {urlCanonica && indexavel && <link rel=\"alternate\" hreflang=\"pt-BR\" href={urlCanonica} />}\n    {urlCanonica && indexavel && <link rel=\"alternate\" hreflang=\"x-default\" href={urlCanonica} />}", 1)
open(p, 'w', encoding='utf8').write(s)
print('ok')

// robots.txt v5 (06/11/2026) — gerado por código conforme o ambiente: prévia/teste = Disallow total; produção = regras abaixo.
// Comparado com o do Arthur (41 grupos, só bloqueia copiadores; não declara IA nem filtros) e o da Casa Paris (libera tudo,
// inclusive robôs de treino, com Crawl-delay). Ver docs/ROBOTS_V5.md.
// Política de IA CONFIGURÁVEL (decisão do Samuel), por variáveis do Pages:
//   ROBOTS_IA_EXTENDIDOS=1 (padrão) libera Google-Extended e Applebot-Extended (aparecer em respostas de IA do Google/Apple);
//   ROBOTS_BLOQUEAR_TREINO=1 (padrão) bloqueia robôs que só treinam modelo (GPTBot, CCBot, ClaudeBot, Bytespider, meta-externalagent…).
import type { APIRoute } from 'astro';
import { indexavelNoHost } from '../lib/config';
import { ORIGEM_CANONICA } from '../lib/seo';
import { env as envWorkers } from 'cloudflare:workers';

export const prerender = false;

// Robôs de BUSCA/RESPOSTA por IA: trazem visita e citação → liberados.
const BUSCA_IA = ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Applebot', 'DuckAssistBot', 'MistralAI-User'];
// Tokens de controle de uso em IA do Google e da Apple (não afetam a busca comum).
const IA_EXTENDIDOS = ['Google-Extended', 'Applebot-Extended'];
// Robôs que só TREINAM modelo (sem visita de volta).
const TREINO_IA = ['GPTBot', 'CCBot', 'ClaudeBot', 'anthropic-ai', 'Bytespider', 'meta-externalagent', 'cohere-training-data-crawler', 'Diffbot', 'omgili', 'ImagesiftBot'];
// Copiadores de site e ferramentas de SEO agressivas (o Arthur bloqueia ~40; aqui os que ainda existem).
const COPIADORES = ['HTTrack', 'WebCopier', 'WebStripper', 'WebZIP', 'Offline Explorer', 'TeleportPro', 'SiteSnagger', 'MJ12bot', 'DotBot', 'BLEXBot', 'DataForSeoBot', 'serpstatbot', 'Barkrowler', 'MegaIndex.ru'];
// Ferramentas de SEO que respeitam Crawl-delay: liberadas, mas devagar.
const LENTOS = ['AhrefsBot', 'SemrushBot', 'Yandex'];

// Não rastrear: API, área do cliente, páginas pessoais, busca interna, ordenação, rastreamento de campanha e filtros sem valor.
// Paginação da lista e das páginas de bairro/coleção continua rastreável. CSS, JS, fontes e imagens liberados.
const REGRAS = [
  'Allow: /',
  'Allow: /_astro/',
  'Allow: /v/',
  'Allow: /fonts/',
  'Allow: /img/',
  'Allow: /js/',
  'Disallow: /api/',
  'Disallow: /area-do-cliente',
  'Disallow: /minha-conta',
  'Disallow: /favoritos',
  'Disallow: /comparar',
  'Disallow: /obrigado',
  'Disallow: /*?*utm_',
  'Disallow: /*?*gclid=',
  'Disallow: /*?*fbclid=',
  'Disallow: /*?*ordem=',
  'Disallow: /*?*visao=',
  'Disallow: /*?*q=',
  'Disallow: /*?',
  'Allow: /imoveis?pagina=',
  'Allow: /blog?pagina=',
  'Allow: /imoveis/*?pagina=',
  'Allow: /bairro/*?pagina=',
];

const SITEMAPS = ['lancamentos', 'paginas', 'tipos', 'quartos', 'precos', 'caracteristicas', 'bairros', 'bairro-colecoes', 'imoveis', 'predios', 'blog'];

function chave(nome: string, padrao: boolean): boolean {
  const de = (globalThis as { __LAUPP_ENV?: Record<string, unknown> }).__LAUPP_ENV ?? {};
  const v = (de[nome] ?? (envWorkers as Record<string, unknown>)[nome]) as string | undefined;
  return v === undefined || v === '' ? padrao : v === '1';
}

export function montarRobots(opcoes: { extendidos: boolean; bloquearTreino: boolean }): string {
  const grupo = (bots: string[], linhas: string[]): string[] => [...bots.map((b) => `User-agent: ${b}`), ...linhas, ''];
  return [
    '# laupp.com.br — Samuel Laupp, corretor de imóveis em Praia Grande/SP (CRECI-SP 200890-F)',
    '# Política de robôs de IA: busca/resposta liberada; treino ' + (opcoes.bloquearTreino ? 'bloqueado' : 'liberado') + '. Ver /llms.txt.',
    '',
    ...grupo(['*'], REGRAS),
    ...grupo(['Googlebot', 'Bingbot'], REGRAS),
    ...grupo(BUSCA_IA, REGRAS),
    ...grupo(IA_EXTENDIDOS, opcoes.extendidos ? REGRAS : ['Disallow: /']),
    ...grupo(TREINO_IA, opcoes.bloquearTreino ? ['Disallow: /'] : REGRAS),
    ...grupo(LENTOS, [...REGRAS, 'Crawl-delay: 10']),
    ...grupo(COPIADORES, ['Disallow: /']),
    `Sitemap: ${ORIGEM_CANONICA}/sitemap.xml`,
    ...SITEMAPS.map((f) => `Sitemap: ${ORIGEM_CANONICA}/sitemap-${f}.xml`),
    '',
  ].join('\n');
}

export const GET: APIRoute = ({ url }) => {
  const corpo = indexavelNoHost(url.hostname)
    ? montarRobots({ extendidos: chave('ROBOTS_IA_EXTENDIDOS', true), bloquearTreino: chave('ROBOTS_BLOQUEAR_TREINO', true) })
    : [`# Cópia/teste do site da Laupp Imóveis. O endereço oficial é ${ORIGEM_CANONICA}/`, 'User-agent: *', 'Disallow: /', ''].join('\n');
  return new Response(corpo, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};

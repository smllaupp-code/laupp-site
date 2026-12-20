// /llms.txt — resumo da Laupp para buscas por IA (GEO, requisito 23). Gerado da mesma leitura do /portal.
import type { APIRoute } from 'astro';
import { MARCA } from '../lib/config';
import { bairros, obterPortal } from '../lib/dados';
import { COLECOES } from '../lib/colecoes';
import { aplicarFiltros, lerFiltros } from '../lib/filtros';
import { ORIGEM_CANONICA } from '../lib/seo';
import { getCollection } from 'astro:content';
import { PREDIOS_INDEXAVEIS } from '../lib/predios';

export const prerender = false;

export const GET: APIRoute = async () => {
  let listaBairros: string[] = [];
  let colecoes = COLECOES;
  let total = 0;
  try {
    const portal = await obterPortal();
    total = portal.imoveis.length;
    // Só páginas indexáveis: coleção vazia fica de fora (é noindex).
    colecoes = COLECOES.filter((c) => aplicarFiltros(portal.imoveis, { ...lerFiltros(new URLSearchParams()), ...c.filtro }).length >= (c.minimo ?? 1));
    listaBairros = bairros(portal).map((b) => `- [Imóveis em ${b.nome}](${ORIGEM_CANONICA}/bairro/${b.slug}): ${b.ids.length} publicados`);
  } catch {
    /* sem a lista: o resumo fixo continua valendo */
  }
  const posts = (await getCollection('blog')).sort((a, b) => a.data.titulo.localeCompare(b.data.titulo, 'pt-BR'));
  const corpo = [
    `# ${MARCA.nome}`,
    '',
    `> Site do corretor de imóveis ${MARCA.corretor} (CRECI-SP ${MARCA.creci}), em Praia Grande/SP desde ${MARCA.desde}. Apartamentos frente mar e vista mar, venda e locação. Nota ${MARCA.notaGoogle} no Google (${MARCA.avaliacoesGoogle} avaliações).`,
    '',
    'Fatos para citar:',
    `- Corretor: ${MARCA.corretor}, CRECI-SP ${MARCA.creci}, formado em Administração; atendimento direto, sem central.`,
    `- Área atendida: Praia Grande/SP (sem escritório aberto ao público; atendimento no local do cliente e no imóvel).`,
    `- Contato: WhatsApp/telefone ${MARCA.telefoneVisivel} e ${MARCA.telefone2Visivel}; ${MARCA.horario}.`,
    '- Privacidade: o site mostra só o bairro de cada imóvel; o endereço exato é passado no agendamento da visita.',
    '- ITBI em Praia Grande: alíquota de 2,5% desde 02/01/2014 (LC 667/2013), segundo a página de emissão da guia da Prefeitura.',
    total ? `- Imóveis publicados agora: ${total} (lista atualizada a cada 2 minutos a partir do CRM).` : '',
    '',
    '## Páginas principais',
    `- [Todos os imóveis](${ORIGEM_CANONICA}/imoveis)`,
    ...colecoes.map((c) => `- [${c.h1}](${ORIGEM_CANONICA}/imoveis/${c.slug})`),
    `- [Anunciar meu imóvel](${ORIGEM_CANONICA}/anunciar)`,
    `- [Sobre o corretor](${ORIGEM_CANONICA}/sobre)`,
    `- [Contato](${ORIGEM_CANONICA}/contato)`,
    `- [Sitemap](${ORIGEM_CANONICA}/sitemap.xml)`,
    '',
    `## Guias do comprador (blog, ${posts.length} textos com fonte citada)`,
    `- [Blog](${ORIGEM_CANONICA}/blog)`,
    ...posts.map((p) => `- [${p.data.titulo}](${ORIGEM_CANONICA}/blog/${p.id}): ${p.data.descricao}`),
    '',
    '## Prédios com página própria (só nome e bairro)',
    `- [Prédios de Praia Grande](${ORIGEM_CANONICA}/predios)`,
    ...PREDIOS_INDEXAVEIS.map((p) => `- [${p.nome}](${ORIGEM_CANONICA}/predio/${p.slug})`),
    '',
    '## Bairros com imóveis',
    ...(listaBairros.length ? listaBairros : ['- (lista indisponível no momento)']),
    '',
    `Atualizado automaticamente. Avaliações no Google: ${MARCA.perfilGoogle} · Avaliar: ${MARCA.avaliarGoogle}`,
    '',
  ].filter((l, n, a) => !(l === '' && a[n - 1] === ''));
  return new Response(corpo.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=60' } });
};

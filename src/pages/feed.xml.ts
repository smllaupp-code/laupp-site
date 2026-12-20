// /feed.xml — RSS 2.0 dos imóveis mais novos (sem biblioteca: XML próprio, mesma leitura do /portal, cache 60 s).
// Para leitores de feed, Zapier/IFTTT e a ponte. Sem endereço: só título, bairro, preço, foto e link.
import type { APIRoute } from 'astro';
import { obterPortal, recentes, urlImovel } from '../lib/dados';
import { escaparXml, reais } from '../lib/formatar';
import { imagemLargura } from '../lib/apoio';
import { MARCA } from '../lib/config';
import { ORIGEM_CANONICA } from '../lib/seo';

export const prerender = false;

export const GET: APIRoute = async () => {
  let portal;
  try {
    portal = await obterPortal();
  } catch {
    return new Response('Feed indisponível no momento.', { status: 503, headers: { 'Retry-After': '120', 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const itens = recentes(portal, 30).map((i) => {
    const url = `${ORIGEM_CANONICA}${urlImovel(i)}`;
    const preco = i.sobConsulta ? 'Preço sob consulta' : reais(i.venda ? i.preco : i.precoAluguel);
    const desc = [i.categoriaRotulo, i.bairro ? `${i.bairro}, Praia Grande` : 'Praia Grande', preco, i.frenteMar ? 'frente mar' : i.vistaMar ? 'vista mar' : ''].filter(Boolean).join(' · ');
    return [
      '    <item>',
      `      <title>${escaparXml(i.titulo)}</title>`,
      `      <link>${escaparXml(url)}</link>`,
      `      <guid isPermaLink="false">laupp-imovel-${i.codigo}</guid>`,
      i.criadoEm ? `      <pubDate>${new Date(i.criadoEm).toUTCString()}</pubDate>` : '',
      `      <description>${escaparXml(desc)}</description>`,
      i.bairro ? `      <category>${escaparXml(i.bairro)}</category>` : '',
      i.foto ? `      <enclosure url="${escaparXml(imagemLargura(i.foto, 1200))}" type="image/jpeg" length="0" />` : '',
      '    </item>',
    ].filter(Boolean).join('\n');
  });
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escaparXml(MARCA.nome)} — imóveis novos</title>`,
    `    <link>${ORIGEM_CANONICA}/imoveis</link>`,
    `    <atom:link href="${ORIGEM_CANONICA}/feed.xml" rel="self" type="application/rss+xml" />`,
    '    <description>Imóveis novos em Praia Grande/SP, frente e vista mar, do corretor Samuel Laupp.</description>',
    '    <language>pt-BR</language>',
    ...itens,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=60' } });
};

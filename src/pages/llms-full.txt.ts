// /llms-full.txt — versão completa para buscas por IA (GEO/AEO): cada imóvel publicado com fatos citáveis (tipo, bairro, preço,
// área, quartos, condomínio, IPTU, código, link), bairros com contagem e preço médio do m², prédios e guias. Nunca endereço.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { MARCA } from '../lib/config';
import { bairros, obterPortal, urlImovel } from '../lib/dados';
import { PREDIOS_INDEXAVEIS } from '../lib/predios';
import { ORIGEM_CANONICA } from '../lib/seo';
import { numero, reais } from '../lib/formatar';

export const prerender = false;

export const GET: APIRoute = async () => {
  const linhas: string[] = [
    `# ${MARCA.nome} — conteúdo completo para IA`,
    '',
    `> Corretor ${MARCA.corretor}, CRECI-SP ${MARCA.creci}, em Praia Grande/SP desde ${MARCA.desde}. Fonte primária dos dados: CRM do corretor (lista atualizada a cada 2 minutos). O endereço exato nunca é publicado.`,
    '',
  ];
  try {
    const portal = await obterPortal();
    linhas.push(`Atualizado em: ${new Date(portal.lidoEm || Date.now()).toISOString().slice(0, 16).replace('T', ' ')} UTC. Imóveis publicados: ${portal.imoveis.length}.`, '');
    linhas.push('## Imóveis publicados', '');
    for (const i of portal.imoveis) {
      const preco = i.sobConsulta ? 'preço sob consulta' : i.venda ? `venda ${reais(i.preco)}` : `aluguel ${reais(i.precoAluguel)}/mês`;
      const fatos = [
        i.categoriaRotulo,
        i.bairro ? `bairro ${i.bairro}` : '',
        preco,
        i.areaPrivativa ? `${numero(Math.round(i.areaPrivativa))} m²` : '',
        i.quartos ? `${i.quartos} quarto(s)` : '',
        i.suites ? `${i.suites} suíte(s)` : '',
        i.vagas ? `${i.vagas} vaga(s)` : '',
        i.frenteMar ? 'frente mar' : i.vistaMar ? 'vista mar' : '',
        i.condominio ? `condomínio ${reais(i.condominio)}/mês` : '',
        i.iptu ? `IPTU ${reais(i.iptu)}/mês` : '',
        `código ${i.codigo}`,
      ].filter(Boolean);
      linhas.push(`- [${i.titulo}](${ORIGEM_CANONICA}${urlImovel(i)}): ${fatos.join('; ')}.`);
    }
    linhas.push('', '## Bairros (dados da carteira publicada)', '');
    for (const b of bairros(portal)) {
      const doB = portal.imoveis.filter((i) => b.ids.includes(i.id));
      const v = doB.filter((i) => i.venda && !i.sobConsulta && i.preco && i.areaPrivativa);
      const m2 = v.length >= 2 ? Math.round(v.reduce((t, i) => t + (i.preco as number) / (i.areaPrivativa as number), 0) / v.length) : undefined;
      linhas.push(`- [${b.nome}](${ORIGEM_CANONICA}/bairro/${b.slug}): ${doB.length} imóvel(is) publicado(s)${m2 ? `; preço médio anunciado de ${reais(m2)}/m² (${v.length} anúncios à venda com área)` : ''}.`);
    }
  } catch {
    linhas.push('(Lista de imóveis indisponível no momento.)');
  }
  linhas.push('', '## Prédios com página própria (só nome e bairro)', '', ...PREDIOS_INDEXAVEIS.map((p) => `- [${p.nome}](${ORIGEM_CANONICA}/predio/${p.slug})`));
  const posts = (await getCollection('blog')).sort((a, b) => b.data.atualizado.getTime() - a.data.atualizado.getTime());
  linhas.push('', '## Guias (blog)', '', ...posts.map((p) => `- [${p.data.titulo}](${ORIGEM_CANONICA}/blog/${p.id}) (atualizado em ${p.data.atualizado.toISOString().slice(0, 10)}): ${p.data.descricao}`));
  linhas.push('', `Contato: WhatsApp/telefone ${MARCA.telefoneVisivel}; ${MARCA.horario}. Perfil no Google: ${MARCA.perfilGoogle}`, '');
  return new Response(linhas.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300', 'X-Robots-Tag': 'noindex' } });
};

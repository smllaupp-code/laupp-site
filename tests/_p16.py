import os
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')

def rw(p, pares):
    s = open(p, encoding='utf8').read()
    for a, b in pares:
        assert a in s, (p, a[:70])
        s = s.replace(a, b, 1)
    open(p, 'w', encoding='utf8').write(s)

# ---- speculation rules (prefetch das fichas e das listas ao passar o dedo/mouse) + CSP
rw('lib/seguranca.ts', [("    `script-src 'self' 'sha256-${hashTema}'", "    `script-src 'self' 'sha256-${hashTema}' 'inline-speculation-rules'")])
rw('layouts/Base.astro', [("    <script is:inline set:html={SCRIPT_TEMA}></script>", "    <script is:inline set:html={SCRIPT_TEMA}></script>\n    <script is:inline type=\"speculationrules\" set:html={JSON.stringify({ prefetch: [{ where: { href_matches: ['/imovel/*', '/imoveis', '/imoveis/*', '/bairro/*', '/predio/*'] }, eagerness: 'moderate' }], prerender: [{ where: { href_matches: '/imovel/*' }, eagerness: 'conservative' }] })}></script>")])

# ---- llms-full.txt: carteira completa citável (sem endereço) + bairros com preço médio do m² + prédios + guias
open('pages/llms-full.txt.ts', 'w', encoding='utf8').write('''// /llms-full.txt — versão completa para buscas por IA (GEO/AEO): cada imóvel publicado com fatos citáveis (tipo, bairro, preço,
// área, quartos, condomínio, IPTU, código, link), bairros com contagem e preço médio do m², prédios e guias. Nunca endereço.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { MARCA } from '../lib/config';
import { bairros, obterPortal, urlImovel } from '../lib/dados';
import { PREDIOS } from '../lib/predios';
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
  linhas.push('', '## Prédios com página própria (só nome e bairro)', '', ...PREDIOS.map((p) => `- [${p.nome}](${ORIGEM_CANONICA}/predio/${p.slug})`));
  const posts = (await getCollection('blog')).sort((a, b) => b.data.atualizado.getTime() - a.data.atualizado.getTime());
  linhas.push('', '## Guias (blog)', '', ...posts.map((p) => `- [${p.data.titulo}](${ORIGEM_CANONICA}/blog/${p.id}) (atualizado em ${p.data.atualizado.toISOString().slice(0, 10)}): ${p.data.descricao}`));
  linhas.push('', `Contato: WhatsApp/telefone ${MARCA.telefoneVisivel}; ${MARCA.horario}. Perfil no Google: ${MARCA.perfilGoogle}`, '');
  return new Response(linhas.join('\\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300', 'X-Robots-Tag': 'noindex' } });
};
''')

# ---- IndexNow automático (produção): compara a lista com o último estado (Cache API) e avisa o que entrou, saiu ou mudou de preço
open('lib/indexnow.ts', 'w', encoding='utf8').write('''// IndexNow automático (Bing, Yandex, Seznam, Naver; o Google lê o sitemap). Só em PRODUÇÃO e com INDEXNOW_KEY.
// Estado = mapa código → preço guardado na Cache API (por data center; duplicata é aceita pelo IndexNow).
// Dispara quando um imóvel entra, sai (410) ou muda de preço; envia as URLs dos imóveis + listas afetadas. Nunca em loop:
// no máximo 1 envio a cada 10 minutos por data center.
import type { Portal } from './modelo';
import { config } from './config';
import { urlImovel } from './dados';
import { ORIGEM_CANONICA } from './seo';
import { slugBairro } from './bairros';

const CHAVE_ESTADO = 'https://laupp.com.br/__indexnow_estado';
const INTERVALO_MS = 10 * 60 * 1000;

type Estado = { em: number; itens: Record<string, { p: number | null; u: string; b: string }> };

function cache(): Cache | undefined {
  return (globalThis as { caches?: CacheStorage & { default?: Cache } }).caches?.default;
}

export function diferencas(antes: Estado['itens'], agora: Estado['itens']): string[] {
  const urls = new Set<string>();
  for (const [cod, a] of Object.entries(agora)) {
    const v = antes[cod];
    if (!v || v.p !== a.p) {
      urls.add(a.u);
      if (a.b) urls.add(`${ORIGEM_CANONICA}/bairro/${a.b}`);
    }
  }
  for (const [cod, v] of Object.entries(antes)) {
    if (!agora[cod]) {
      urls.add(v.u); // saiu: 410 (o buscador remove)
      if (v.b) urls.add(`${ORIGEM_CANONICA}/bairro/${v.b}`);
    }
  }
  if (urls.size) {
    urls.add(`${ORIGEM_CANONICA}/imoveis`);
    urls.add(`${ORIGEM_CANONICA}/`);
  }
  return [...urls].slice(0, 1000);
}

export async function avisarIndexNow(portal: Portal): Promise<{ enviado: number; motivo: string }> {
  const cfg = config();
  if (cfg.ambiente !== 'producao' || !cfg.indexNowKey) return { enviado: 0, motivo: 'fora da produção ou sem chave' };
  const c = cache();
  if (!c) return { enviado: 0, motivo: 'sem Cache API' };
  const agora: Estado['itens'] = {};
  for (const i of portal.imoveis) agora[String(i.codigo)] = { p: i.venda ? i.preco : i.precoAluguel, u: `${ORIGEM_CANONICA}${urlImovel(i)}`, b: i.bairro ? slugBairro(i.bairro) : '' };
  const r = await c.match(new Request(CHAVE_ESTADO));
  const antes: Estado | undefined = r ? ((await r.json()) as Estado) : undefined;
  const salvar = (): Promise<void> => c.put(new Request(CHAVE_ESTADO), new Response(JSON.stringify({ em: Date.now(), itens: agora }), { headers: { 'Cache-Control': 'public, max-age=2592000', 'Content-Type': 'application/json' } }));
  if (!antes) {
    await salvar();
    return { enviado: 0, motivo: 'primeiro estado gravado' };
  }
  if (Date.now() - antes.em < INTERVALO_MS) return { enviado: 0, motivo: 'intervalo mínimo' };
  const urls = diferencas(antes.itens, agora);
  await salvar();
  if (!urls.length) return { enviado: 0, motivo: 'sem mudança' };
  const resp = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: 'laupp.com.br', key: cfg.indexNowKey, keyLocation: `${ORIGEM_CANONICA}/${cfg.indexNowKey}.txt`, urlList: urls }),
    signal: AbortSignal.timeout(5000),
  });
  return { enviado: resp.ok ? urls.length : 0, motivo: `IndexNow respondeu ${resp.status}` };
}
''')

open('pages/api/indexnow.ts', 'w', encoding='utf8').write('''// GET /api/indexnow — verifica a carteira e avisa o IndexNow do que mudou (só produção; idempotente, no máximo 1 envio a cada
// 10 min). Chamado pelo sitemap de imóveis (quando o buscador lê) e pode ser chamado por um agendamento (Cron), com o OK do Samuel.
import type { APIRoute } from 'astro';
import { obterPortal } from '../../lib/dados';
import { avisarIndexNow } from '../../lib/indexnow';

export const prerender = false;

export const GET: APIRoute = async () => {
  const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  try {
    return new Response(JSON.stringify(await avisarIndexNow(await obterPortal())), { headers: h });
  } catch {
    return new Response(JSON.stringify({ enviado: 0, motivo: 'erro' }), { status: 503, headers: h });
  }
};
''')

s = open('pages/sitemap-imoveis.xml.ts', encoding='utf8').read()
print(s)

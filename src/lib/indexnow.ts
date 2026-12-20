// IndexNow automático (Bing, Yandex, Seznam, Naver; o Google lê o sitemap). Só em PRODUÇÃO e com INDEXNOW_KEY.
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

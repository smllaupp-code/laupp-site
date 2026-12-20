// Middleware: (1) www → laupp.com.br (301); (2) 301/302 das URLs antigas do Tecimob, antes do roteamento;
// (3) cabeçalhos de segurança em tudo; (4) noindex fora do host oficial em produção (pages.dev, teste, dev).
import { defineMiddleware } from 'astro:middleware';
import { config, HOST_OFICIAL, indexavelNoHost, renderDeSnapshot } from './lib/config';
import { cabecalhosSeguranca } from './lib/seguranca';
import { destinoTipoAntigo, resolverRedirecionamento } from './lib/redirecionamentos';
import { cortina } from './lib/manutencao';
import { acharBinding, pedidoElegivel, responderSnapshot } from './lib/snapshot';
import { env as envWorkers } from 'cloudflare:workers';
import { TTL_HTML_S, aplicarCabecalhosDegradado } from '../scripts/borda_cache.js';


// 11/11/2026 (auditoria): 1ª visita levava 1,3 s (HTML gerado a cada acesso). Páginas públicas ficam 60 s (era 5 min)
// na borda da Cloudflare, SÓ para quem chega sem cookie (visitante novo e robô do Google). Com cookie, gera na hora.
// Onda 1 (27/11/2026): era 300 s aqui e 60 s no resto; agora a FONTE ÚNICA é scripts/borda_cache.js (60 s).
const CACHE_HTML_S: number = TTL_HTML_S;
const ROTAS_CACHE = /^\/($|imoveis(\/|$)|bairro\/|lancamentos(\/|$)|predio\/|predios$|blog(\/|$)|sobre$|contato$|mapa-de-praia-grande$|dados-praia-grande$)/;
type Runtime = { runtime?: { ctx?: { waitUntil?: (p: Promise<unknown>) => void } } };
function cacheHtml(): Cache | undefined {
  return (globalThis as { caches?: CacheStorage & { default?: Cache } }).caches?.default;
}
function podeCachearHtml(req: Request, url: URL, host: string): boolean {
  return req.method === 'GET' && host === HOST_OFICIAL && !req.headers.get('cookie') && ROTAS_CACHE.test(url.pathname) && (url.search === '' || /^\?pagina=\d{1,3}$/.test(url.search));
}

// B2: o binding SNAPSHOT (R2) vem do runtime do pedido; no Pages (modo avançado) o _worker.js guarda o env em __LAUPP_ENV.
function bindingSnapshot(ctx: { locals: unknown }) {
  return acharBinding(
    () => (ctx.locals as { runtime?: { env?: Record<string, unknown> } }).runtime?.env?.SNAPSHOT, // o getter pode lançar no adaptador novo
    () => (globalThis as { __LAUPP_ENV?: Record<string, unknown> }).__LAUPP_ENV?.SNAPSHOT,
    () => (envWorkers as Record<string, unknown>).SNAPSHOT,
  );
}

// Cabeçalhos finais (segurança, charset, noindex, cache, degradado): usado pelo fluxo normal E pela resposta do snapshot.
async function finalizar(ctx: { locals: App.Locals }, resposta: Response, indexavel: boolean): Promise<Response> {
  const h = new Headers(resposta.headers);
  for (const [k, v] of Object.entries(await cabecalhosSeguranca({ ga4: !!config().ga4Id, meta: !!config().metaPixelId }))) h.set(k, v);
  // SEO item 9: charset explícito no cabeçalho (o Astro manda só "text/html").
  const tipo = h.get('Content-Type') ?? '';
  if (/^(text\/html|application\/xml|text\/xml)\s*$/i.test(tipo)) h.set('Content-Type', `${tipo.trim()}; charset=utf-8`);
  if (!indexavel) h.set('X-Robots-Tag', 'noindex, nofollow');
  else if (ctx.locals.noindex) h.set('X-Robots-Tag', 'noindex');
  if (!h.has('Cache-Control') && (h.get('Content-Type') ?? '').includes('text/html')) {
    h.set('Cache-Control', 'public, max-age=0, must-revalidate');
  }
  // Onda 1 (A2): página de erro (5xx) = noindex + no-store; 503 com Retry-After.
  if ((h.get('Content-Type') ?? '').includes('text/html')) aplicarCabecalhosDegradado(h, resposta.status);
  return new Response(resposta.body, { status: resposta.status, statusText: resposta.statusText, headers: h });
}

const tratar = defineMiddleware(async (ctx, next) => {
  const url = ctx.url;
  const host = url.hostname.toLowerCase();
  if (host === `www.${HOST_OFICIAL}`) {
    return new Response(null, { status: 301, headers: { Location: `https://${HOST_OFICIAL}${url.pathname}${url.search}`, 'Cache-Control': 'public, max-age=86400' } });
  }
  if (ctx.request.method === 'GET' || ctx.request.method === 'HEAD') {
    const r = resolverRedirecionamento(url.pathname);
    // Barra final (fora a raiz): 1 salto direto ao destino final (regra antiga) ou ao caminho sem barra.
    if (url.pathname.length > 1 && url.pathname.endsWith('/') && !url.pathname.startsWith('/_') && !(r && r.status === 410)) {
      const semBarra = url.pathname.replace(/\/+$/, '') || '/';
      const destino = r && r.destino ? r.destino : `${semBarra}${url.search}`;
      return new Response(null, { status: 301, headers: { Location: destino, 'Cache-Control': 'public, max-age=86400' } });
    }
    if (r && r.status === 410) {
      // Página do site antigo sem equivalente (laboratório, endpoint interno): 410 Gone, sem índice.
      const corpo = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Página removida | Laupp Imóveis</title></head><body><main><h1>Esta página foi removida</h1><p><a href="/imoveis">Ver imóveis em Praia Grande</a> · <a href="/">Início</a></p></main></body></html>';
      return new Response(ctx.request.method === 'HEAD' ? null : corpo, { status: 410, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'public, max-age=86400' } });
    }
    if (r && r.destino !== url.pathname) {
      return new Response(null, { status: r.status, headers: { Location: r.destino, 'Cache-Control': r.status === 301 ? 'public, max-age=86400' : 'no-store' } });
    }
    // Release 1 (27/11/2026): slug de tipo renomeado (semi-detached → casa-geminada) vai para o novo com 301.
    const destinoTipo = destinoTipoAntigo(url);
    if (destinoTipo) return new Response(null, { status: 301, headers: { Location: destinoTipo, 'Cache-Control': 'public, max-age=86400' } });
  }
  // Cortina temporária (07/11): só no host oficial; os 301 acima continuam valendo para o Google.
  if (host === HOST_OFICIAL) {
    const c = cortina(url, ctx.request.headers.get('cookie'), ctx.request.method);
    if (c) return c;
  }
  const cachear = podeCachearHtml(ctx.request, url, host);
  const chaveHtml = cachear ? new Request(`${url.origin}${url.pathname}${url.search}`) : undefined;
  if (chaveHtml) {
    try {
      const salvo = await cacheHtml()?.match(chaveHtml);
      if (salvo) {
        const hs = new Headers(salvo.headers);
        hs.set('Cache-Control', 'public, max-age=0, must-revalidate');
        hs.set('X-Laupp-Cache', 'HIT');
        return new Response(salvo.body, { status: salvo.status, headers: hs });
      }
    } catch {
      /* cache é só otimização: segue gerando a página */
    }
  }
  // B2: snapshot em R2 (HTML pré-renderizado). Depois dos redirects e da cortina, depois do cache da borda, ANTES de renderizar.
  // Sem binding/objeto/erro = null = segue o fluxo normal. Rollback: remover o binding SNAPSHOT.
  if (pedidoElegivel(ctx.request.method, host, HOST_OFICIAL, ctx.request.headers.get('cookie'))) {
    const snap = await responderSnapshot(bindingSnapshot(ctx), url, ctx.request.headers.get('if-none-match'));
    if (snap) {
      const ind = indexavelNoHost(host);
      ctx.locals.indexavel = ind;
      return finalizar(ctx, snap, ind);
    }
  }
  const indexavel = indexavelNoHost(host) || renderDeSnapshot(host);
  ctx.locals.indexavel = indexavel;
  const resposta = await next();
  const final = await finalizar(ctx, resposta, indexavel);
  const h = final.headers;
  if (chaveHtml && final.status === 200 && !h.has('Set-Cookie') && (h.get('Content-Type') ?? '').includes('text/html')) {
    try {
      const copia = final.clone();
      const hc = new Headers(copia.headers);
      hc.set('Cache-Control', `public, max-age=${CACHE_HTML_S}`);
      const gravar = cacheHtml()?.put(chaveHtml, new Response(copia.body, { status: 200, headers: hc }));
      const espera = (ctx.locals as Runtime).runtime?.ctx?.waitUntil;
      if (gravar) {
        if (espera) espera.call((ctx.locals as Runtime).runtime?.ctx, gravar.catch(() => undefined));
        else await gravar.catch(() => undefined);
      }
    } catch {
      /* falha ao gravar no cache não afeta a resposta */
    }
  }
  return final;
});

// 12/11/2026: o registro de acesso fica no _worker.js (scripts/registro_visitas.js), antes do cache de HTML.
export const onRequest = tratar;

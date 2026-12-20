// FONTE ÚNICA do cache de HTML na borda (Onda 1, 27/11/2026: A2, A3, 2.3). JavaScript puro, sem dependência:
// - importado por src/middleware.ts e src/lib/imobdeal/api.ts (o Vite empacota);
// - copiado para _worker.js/borda_cache.js por scripts/publicar_teste.mjs e importado por scripts/pages_worker_index.js.
// O teste tests/onda1_estabilidade.test.mjs falha se alguém voltar a escrever o número em outro arquivo.

/** Tempo que o HTML pronto fica na borda (s). Regra do suporte do ImobDeal: lista ≤ 120 s e detalhe ≤ 300 s NO TOTAL. */
export const TTL_HTML_S = 60;
/** Renovação antecipada: cópia com mais de 40 s é entregue na hora e refeita em segundo plano. */
export const RENOVAR_APOS_S = 40;
/** Cópia de RESERVA da última página 200 boa (chave própria). Só é servida quando a página falha (stale-if-error). */
export const RESERVA_HTML_S = 24 * 3600;
/** REV18 (03/12/2026): idade máxima (s) da cópia anterior entregue NA HORA quando a fresca expirou (renova em segundo plano). Só ROTAS_SWR. */
export const SWR_MAX_S = 120;
/** REV18: rotas pesadas de renderizar (lista inteira do portal). Ficha do imóvel (/imovel/) fica de fora: a frescura dela é regra do REV15. */
export const ROTAS_SWR = /^\/(sitemap[^/]*\.xml$|llms(-full)?\.txt$|feed\.xml$|$|contato$|imoveis(\/|$)|bairro\/|lancamentos(\/|$)|predio\/|predios$|blog(\/|$)|sobre$|mapa-de-praia-grande$|dados-praia-grande$)/;
/** Retry-After do estado degradado (503). */
export const RETRY_AFTER_S = 120;

/** Cabeçalhos do estado degradado (A2): 5xx nunca indexa e nunca é guardado; 503 diz quando tentar de novo. Muda `h`. */
export function aplicarCabecalhosDegradado(h, status) {
  if (status < 500) return h;
  if (status === 503) h.set('Retry-After', String(RETRY_AFTER_S));
  if (!/noindex/i.test(h.get('X-Robots-Tag') ?? '')) h.set('X-Robots-Tag', 'noindex');
  h.set('Cache-Control', 'no-store');
  return h;
}

/** Página 503 mínima (quando nem a página de erro do site pôde ser gerada): pt-BR, 1 H1, noindex, sem JSON-LD. */
export const HTML_503 =
  '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<meta name="robots" content="noindex, nofollow"><title>Site em atualização | Samuel Laupp Imóveis</title></head><body><main>' +
  '<h1>Estamos atualizando os imóveis</h1><p>Tente de novo em alguns minutos ou fale com o Samuel Laupp pelo WhatsApp: ' +
  '<a href="https://wa.me/5513981823465">(13) 98182-3465</a>.</p><p><a href="/">Tentar de novo</a></p></main></body></html>';

/** Pode passar pelo cache de HTML? Nunca: POST, /api, área do cliente, links/painel, pedido com sessão ou de formulário enviado. */
export function ehCacheavel(request, url) {
  const cookie = request.headers.get('Cookie') ?? '';
  const comSessao = cookie.includes('laupp_sessao=') || cookie.includes('laupp_link_teste=');
  return (
    request.method === 'GET' &&
    !url.pathname.startsWith('/api/') &&
    !url.pathname.startsWith('/w/') &&
    !url.pathname.startsWith('/painel-links') &&
    !url.pathname.startsWith('/area-do-cliente') &&
    !comSessao &&
    !url.searchParams.has('enviado') &&
    // Revisão independente (27/11): o parâmetro interno da chave da reserva nunca pode vir de fora (desarmaria a reserva de 24 h).
    !url.searchParams.has('__laupp_reserva')
  );
}

const chaveReserva = (url) => new Request(`${url}${url.includes('?') ? '&' : '?'}__laupp_reserva=1`, { method: 'GET' });

/** 20/12/2026 (dossiê da Muse, corte intermitente): sitemaps, llms e feed eram DYNAMIC (gerados na origem a cada pedido). Agora passam pelo mesmo cache de 60 s + reserva de 24 h + SWR do HTML. */
const TIPOS_SEO = /^(application\/(xml|rss\+xml)|text\/(xml|plain))/;
function guardavel(resposta) {
  const tipo = resposta.headers.get('Content-Type') ?? '';
  const cc = resposta.headers.get('Cache-Control') ?? '';
  const tipoOk = tipo.includes('text/html') || TIPOS_SEO.test(tipo);
  return resposta.status === 200 && tipoOk && !resposta.headers.has('Set-Cookie') && !/no-store|private/.test(cc);
}

function respostaDegradada(resposta) {
  if (!resposta) return new Response(HTML_503, { status: 503, headers: aplicarCabecalhosDegradado(new Headers({ 'Content-Type': 'text/html; charset=utf-8' }), 503) });
  const h = aplicarCabecalhosDegradado(new Headers(resposta.headers), resposta.status);
  return new Response(resposta.body, { status: resposta.status, statusText: resposta.statusText, headers: h });
}

/**
 * Cria o fetch do _worker.js com cache de HTML (60 s) + reserva (stale-if-error, 24 h).
 * `opcoes.cache()` e `opcoes.agora()` existem para o teste (padrão: caches.default e Date.now).
 */
export function criarManipulador(servidor, opcoes = {}) {
  const obterCache = opcoes.cache ?? (() => globalThis.caches?.default);
  const agora = opcoes.agora ?? (() => Date.now());
  const renovando = new Set();

  async function guardar(cache, chave, resposta, ctx) {
    const geradoEm = String(agora());
    const fresca = new Headers(resposta.headers);
    fresca.set('Cache-Control', `public, max-age=${TTL_HTML_S}`);
    fresca.set('X-Laupp-Gerado-Em', geradoEm);
    const reserva = new Headers(fresca);
    reserva.set('Cache-Control', `public, max-age=${RESERVA_HTML_S}`);
    // Revisão independente (27/11): sem text() (decodificar e recodificar o HTML inteiro gasta CPU justo no miss da home, onde o limite é 10 ms):
    // o corpo é dividido em dois fluxos (tee) e cada cópia vai ao cache sem passar por string.
    const [paraCache, paraReserva] = resposta.clone().body.tee();
    const p = Promise.all([
      cache.put(chave, new Response(paraCache, { status: 200, headers: fresca })),
      cache.put(chaveReserva(chave.url), new Response(paraReserva, { status: 200, headers: reserva })),
    ]).catch(() => {});
    if (ctx?.waitUntil) ctx.waitUntil(p);
    else await p;
  }

  /** Gera a página; 200 bom vai ao cache e à reserva; falha (exceção ou 5xx) devolve a reserva (STALE) ou o 503 do A2. */
  async function gerar(request, env, ctx, cache, chave) {
    let resposta;
    try {
      resposta = await servidor.fetch(request, env, ctx);
    } catch {
      resposta = undefined;
    }
    if (resposta && resposta.status < 500) {
      if (guardavel(resposta)) await guardar(cache, chave, resposta, ctx);
      return resposta;
    }
    try {
      const reserva = await cache.match(chaveReserva(chave.url));
      if (reserva) {
        const h = new Headers(reserva.headers);
        h.set('Cache-Control', 'public, max-age=0, must-revalidate');
        h.set('X-Laupp-Cache', 'STALE');
        return new Response(reserva.body, { status: 200, headers: h });
      }
    } catch {
      /* sem reserva: segue para o 503 */
    }
    return respostaDegradada(resposta);
  }

  return async function fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cache = obterCache();
    if (!ehCacheavel(request, url) || !cache) return servidor.fetch(request, env, ctx);
    const chave = new Request(url.toString(), { method: 'GET' });
    try {
      const salvo = await cache.match(chave);
      if (salvo) {
        const h = new Headers(salvo.headers);
        h.set('Cache-Control', 'public, max-age=0, must-revalidate');
        h.set('X-Laupp-Cache', 'HIT');
        const geradoEm = Number(salvo.headers.get('X-Laupp-Gerado-Em') ?? 0);
        const chaveTxt = url.toString();
        if (geradoEm > 0 && agora() - geradoEm > RENOVAR_APOS_S * 1000 && !renovando.has(chaveTxt)) {
          renovando.add(chaveTxt);
          const pedido = new Request(request.url, { method: 'GET', headers: request.headers });
          const p = gerar(pedido, env, ctx, cache, chave).catch(() => {}).finally(() => renovando.delete(chaveTxt));
          if (ctx?.waitUntil) ctx.waitUntil(p);
        }
        return new Response(salvo.body, { status: salvo.status, headers: h });
      }
      // REV18: a fresca expirou. Em ponto de presença com pouco tráfego quase todo pedido cai aqui e o render completo no caminho do visitante
      // estourava o limite de CPU (1102, 03/12/2026). Se há cópia de até SWR_MAX_S, entrega já e renova em segundo plano.
      if (ctx?.waitUntil && ROTAS_SWR.test(url.pathname)) {
        const anterior = await cache.match(chaveReserva(chave.url));
        const geradaEm = Number(anterior?.headers.get('X-Laupp-Gerado-Em') ?? 0);
        if (anterior && geradaEm > 0 && agora() - geradaEm <= SWR_MAX_S * 1000) {
          const chaveTxt = url.toString();
          if (!renovando.has(chaveTxt)) {
            renovando.add(chaveTxt);
            const pedido = new Request(request.url, { method: 'GET', headers: request.headers });
            ctx.waitUntil(gerar(pedido, env, ctx, cache, chave).catch(() => {}).finally(() => renovando.delete(chaveTxt)));
          }
          const hs = new Headers(anterior.headers);
          hs.set('Cache-Control', 'public, max-age=0, must-revalidate');
          hs.set('X-Laupp-Cache', 'STALE-SWR');
          return new Response(anterior.body, { status: 200, headers: hs });
        }
      }
    } catch {
      /* segue sem cache */
    }
    return gerar(request, env, ctx, cache, chave);
  };
}

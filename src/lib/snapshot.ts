// B2 (20/12/2026): HTML pré-renderizado fora do Worker (GitHub Actions) e servido do R2, sem render no pedido.
// Módulo PURO (sem import do Astro/Cloudflare) para ser testável. Nunca lança: qualquer falha = null = o site renderiza como antes.
// Chave R2 = `v1/<caminho>.html`. Parâmetros que não mudam o conteúdo (?r=, utm_*, fbclid...) não entram na chave;
// parâmetro que MUDA o conteúdo (filtros, ?c=, ?q=...) torna o pedido não elegível (renderiza normal).

export const PREFIXO_CHAVE = 'v1';
/** Mais velho que isto = o Actions parou: ignora o snapshot e renderiza ao vivo (mais lento, mas nunca congela). */
export const IDADE_MAX_SNAPSHOT_S = 30 * 60;
export const CACHE_CONTROL_SNAPSHOT = 'public, max-age=0, s-maxage=60, stale-while-revalidate=300';

/** Estrutura mínima do R2 que usamos (compatível com R2Bucket/R2ObjectBody da Cloudflare). */
export interface ObjetoR2 {
  body: ReadableStream | null;
  httpEtag?: string;
  etag?: string;
  /** Quando o objeto foi gravado no R2 (o GitHub Actions regrava tudo a cada rodada). */
  uploaded?: Date;
}
export interface BucketR2 {
  get(chave: string): Promise<ObjetoR2 | null>;
}

/** Parâmetros que mudam o conteúdo da página: pedido com qualquer um deles NÃO usa snapshot. */
export const PARAMS_FUNCIONAIS: ReadonlySet<string> = new Set([
  'tipo', 'bairro', 'quartos', 'banheiros', 'suites', 'cmax', 'vagas', 'amin', 'amax', 'caract', 'min', 'max', 'praia', 'mar',
  'negocio', 'q', 'ordem', 'c', 'ids', 'tag', 'secao', 'enviado', 'codigo', 'ver',
]);

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FIXAS = new Set(['/', '/imoveis', '/comparar', '/favoritos', '/blog']);

/**
 * Normaliza o pedido para a rota canônica do snapshot: '/', '/imoveis', '/imoveis?pagina=2', '/bairro/<slug>'...
 * Devolve null se a rota não é elegível ou se há parâmetro que muda o conteúdo.
 */
export function rotaCanonica(url: URL): string | null {
  let caminho = url.pathname;
  if (caminho.length > 1) caminho = caminho.replace(/\/+$/, '');
  let ehLista = false;
  if (FIXAS.has(caminho)) ehLista = caminho === '/imoveis';
  else {
    const m = /^\/bairro\/([^/]+)$/.exec(caminho);
    if (!m || !SLUG.test(m[1]) || m[1].length > 60) return null;
  }
  for (const nome of url.searchParams.keys()) if (PARAMS_FUNCIONAIS.has(nome.toLowerCase())) return null;
  const pag = url.searchParams.get('pagina');
  if (pag !== null && /^\d{1,3}$/.test(pag) && Number(pag) >= 1 && (ehLista || caminho.startsWith('/bairro/') || caminho === '/blog')) {
    const n = Number(pag);
    return n > 1 ? `${caminho}?pagina=${n}` : caminho;
  }
  return caminho; // sem ?pagina= ou ?pagina=abc (inválido, ignorado) = página 1
}

/** Chave do objeto no R2 (ou null se não elegível). '/' vira `v1/index.html`; '/imoveis?pagina=2' vira `v1/imoveis/pagina-2.html`. */
export function chaveSnapshot(url: URL): string | null {
  const rota = rotaCanonica(url);
  if (rota === null) return null;
  const [caminho, query] = rota.split('?');
  const base = caminho === '/' ? 'index' : caminho.slice(1);
  const pag = query ? /pagina=(\d+)/.exec(query)?.[1] : undefined;
  return pag ? `${PREFIXO_CHAVE}/${base}/pagina-${pag}.html` : `${PREFIXO_CHAVE}/${base}.html`;
}

function etagDe(o: ObjetoR2): string | undefined {
  const e = o.httpEtag ?? (o.etag ? `"${o.etag}"` : undefined);
  return e && e.length < 200 ? e : undefined;
}

function bateEtag(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false;
  const limpa = (s: string) => s.trim().replace(/^W\//, '');
  return ifNoneMatch.split(',').some((v) => v.trim() === '*' || limpa(v) === limpa(etag));
}

/** Resposta do snapshot (200 com corpo em stream, ou 304) ou null (sem binding, sem objeto, rota não elegível ou erro). Nunca lança. */
export async function responderSnapshot(bucket: BucketR2 | undefined | null, url: URL, ifNoneMatch: string | null = null, agoraMs: number = Date.now()): Promise<Response | null> {
  try {
    if (!bucket || typeof bucket.get !== 'function') return null;
    const chave = chaveSnapshot(url);
    if (!chave) return null;
    const obj = await bucket.get(chave);
    if (!obj || !obj.body) return null;
    if (obj.uploaded instanceof Date && agoraMs - obj.uploaded.getTime() > IDADE_MAX_SNAPSHOT_S * 1000) return null;
    const h = new Headers({
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': CACHE_CONTROL_SNAPSHOT,
      'X-Laupp-Snapshot': 'HIT',
    });
    const etag = etagDe(obj);
    if (etag) h.set('ETag', etag);
    if (etag && bateEtag(ifNoneMatch, etag)) {
      try { await obj.body.cancel(); } catch { /* corpo não usado */ }
      h.delete('Content-Type');
      return new Response(null, { status: 304, headers: h });
    }
    return new Response(obj.body, { status: 200, headers: h });
  } catch {
    return null;
  }
}

/** Binding SNAPSHOT: o primeiro candidato que parece um R2 (tem .get). Nunca lança. */
export function acharBinding(...candidatos: Array<(() => unknown) | unknown>): BucketR2 | undefined {
  for (const c of candidatos) {
    try {
      const v = typeof c === 'function' ? (c as () => unknown)() : c;
      if (v && typeof (v as BucketR2).get === 'function') return v as BucketR2;
    } catch { /* candidato indisponível */ }
  }
  return undefined;
}

/** O pedido pode ser servido por snapshot? Só GET, host oficial ou *.pages.dev, sem cookie de sessão/usuário. */
export function pedidoElegivel(metodo: string, host: string, hostOficial: string, cookie: string | null): boolean {
  if (metodo !== 'GET') return false;
  const h = host.toLowerCase();
  if (h !== hostOficial && !h.endsWith('.pages.dev')) return false;
  return !/(?:^|;\s*)(laupp_sessao|laupp_link_teste|laupp_ver)=/.test(cookie ?? '');
}

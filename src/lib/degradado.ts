// Estado degradado (Onda 1, A2, 27/11/2026): o portal/Worker falhou e a página mostra <ErroAmigavel />.
// HTTP 503 real (o middleware põe Retry-After, X-Robots-Tag noindex e no-store), <meta robots noindex, nofollow>
// e NENHUM JSON-LD de página comercial (o buscador não pode tratar a página de erro como página real).

interface AstroDegradavel {
  response: { status?: number };
  locals: App.Locals;
}

/** Marca a página como degradada: status 503 + aviso para o Base.astro (robots e schema). */
export function marcarDegradado(astro: AstroDegradavel): void {
  astro.response.status = 503;
  astro.locals.degradado = true;
}

export interface EntradaCabeca {
  indexavel: boolean;
  noindex: boolean;
  degradado: boolean;
  esquemas: Record<string, unknown>[];
}

/** robots e JSON-LD da cabeça da página. */
export function cabecaPagina(e: EntradaCabeca): { robots: string; esquemas: Record<string, unknown>[] } {
  if (e.degradado) return { robots: 'noindex, nofollow', esquemas: [] };
  const robots = !e.indexavel ? 'noindex, nofollow' : e.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large';
  return { robots, esquemas: e.esquemas };
}

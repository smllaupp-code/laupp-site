// Avaliações REAIS do Perfil da Empresa no Google (rodada 2, 20/12/2026).
// Fonte trocável: JSON no cache da borda (Cache API) ou KV, preenchido por um job que chama a Places API (New) ou a Business Profile API.
// ENQUANTO NÃO HOUVER FONTE: lista vazia e a tela mostra só a nota (MARCA.notaGoogle) e o link "Ver todas no Google". NUNCA texto inventado.
// Formato de cada item: { autor, foto?, nota (1-5), texto, data (ISO), link? }.
export interface AvaliacaoGoogle {
  autor: string;
  foto?: string;
  nota: number;
  texto: string;
  data: string;
  link?: string;
}

const CHAVE_BORDA = 'https://laupp.com.br/_cache/avaliacoes-google.json';

/** Sanitiza o que veio da fonte: só nota 4-5, texto de 20 a 400 caracteres, foto só de host do Google, no máximo `max` itens. */
export function sanitizarAvaliacoes(bruto: unknown, max = 6): AvaliacaoGoogle[] {
  if (!Array.isArray(bruto)) return [];
  const ok: AvaliacaoGoogle[] = [];
  for (const r of bruto) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    const autor = typeof o.autor === 'string' ? o.autor.trim().slice(0, 60) : '';
    const texto = typeof o.texto === 'string' ? o.texto.trim() : '';
    const nota = Number(o.nota);
    const data = typeof o.data === 'string' ? o.data : '';
    if (!autor || texto.length < 20 || nota < 4 || nota > 5 || Number.isNaN(Date.parse(data))) continue;
    const foto = typeof o.foto === 'string' && /^https:\/\/lh\d\.googleusercontent\.com\//.test(o.foto) ? o.foto : undefined;
    const link = typeof o.link === 'string' && /^https:\/\/(www\.)?(google\.com|maps\.google\.com|g\.page|maps\.app\.goo\.gl)\//.test(o.link) ? o.link : undefined;
    ok.push({ autor, foto, nota: Math.round(nota), texto: texto.length > 400 ? `${texto.slice(0, 397)}...` : texto, data, link });
    if (ok.length >= max) break;
  }
  return ok;
}

/** Lê do cache da borda; qualquer falha = lista vazia (a tela mostra só a nota e o link). */
export async function lerAvaliacoesGoogle(): Promise<AvaliacaoGoogle[]> {
  try {
    const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
    const r = await cache?.match(new Request(CHAVE_BORDA));
    if (!r) return [];
    return sanitizarAvaliacoes(await r.json());
  } catch {
    return [];
  }
}

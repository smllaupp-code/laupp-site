// Taxa média de juros do financiamento imobiliário (Banco Central, SGS 20772: pessoas físicas, taxas de mercado, % a.a.).
// Buscada SÓ no servidor, no máximo 1 vez por dia por data center (Cache API, 24 h); a página nunca espera mais que 4 s.
// Sem chave. Se o Banco Central falhar, usa o último valor conhecido (conferido em 06/11/2026: 14,20% a.a., set/2026).
const SERIE = 20772;
const URL_SGS = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${SERIE}/dados/ultimos/1?formato=json`;
const UM_DIA_S = 24 * 3600;
const RESERVA: TaxaJuros = { anual: 14.2, referencia: '09/2026', fonte: 'reserva' };

export interface TaxaJuros {
  /** % ao ano */
  anual: number;
  /** mês de referência (MM/AAAA) */
  referencia: string;
  fonte: 'bcb' | 'reserva';
}

let naMemoria: { taxa: TaxaJuros; ate: number } | undefined;

function cache(): Cache | undefined {
  return (globalThis as { caches?: CacheStorage & { default?: Cache } }).caches?.default;
}

export async function taxaJuros(): Promise<TaxaJuros> {
  if (naMemoria && naMemoria.ate > Date.now()) return naMemoria.taxa;
  const chave = new Request(`${URL_SGS}&__laupp=1`);
  try {
    const salvo = await cache()?.match(chave);
    if (salvo) {
      const t = (await salvo.json()) as TaxaJuros;
      naMemoria = { taxa: t, ate: Date.now() + 3600_000 };
      return t;
    }
  } catch {
    /* segue */
  }
  try {
    const r = await fetch(URL_SGS, { headers: { accept: 'application/json', 'user-agent': 'laupp-site/1.0' }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { data?: string; valor?: string }[];
    const v = Number(j?.[0]?.valor);
    const d = j?.[0]?.data ?? '';
    if (!Number.isFinite(v) || v <= 0 || v > 60) throw new Error('valor fora do esperado');
    const t: TaxaJuros = { anual: v, referencia: d.slice(3), fonte: 'bcb' };
    naMemoria = { taxa: t, ate: Date.now() + 3600_000 };
    try {
      await cache()?.put(chave, new Response(JSON.stringify(t), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${UM_DIA_S}` } }));
    } catch {
      /* sem Cache API */
    }
    return t;
  } catch {
    naMemoria = { taxa: RESERVA, ate: Date.now() + 600_000 }; // tenta de novo em 10 min, nunca em loop
    return RESERVA;
  }
}

/** Cálculo puro (testável): primeira e última parcela no SAC, parcela fixa na Price e juros totais. */
export function simular(valorFinanciado: number, taxaAnualPct: number, meses: number): { price: number; sacPrimeira: number; sacUltima: number; jurosPrice: number; jurosSac: number } {
  const i = (1 + taxaAnualPct / 100) ** (1 / 12) - 1;
  const price = i === 0 ? valorFinanciado / meses : (valorFinanciado * i) / (1 - (1 + i) ** -meses);
  const amort = valorFinanciado / meses;
  const sacPrimeira = amort + valorFinanciado * i;
  const sacUltima = amort + amort * i;
  const jurosSac = (i * amort * meses * (meses + 1)) / 2;
  return { price, sacPrimeira, sacUltima, jurosPrice: price * meses - valorFinanciado, jurosSac };
}

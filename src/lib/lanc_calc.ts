// Cálculos financeiros dos lançamentos (parcela SAC/Price, renda necessária, "cabe no meu bolso").
// Dono: engenheiro. Roda no navegador e no build: NÃO importar lancamentos.json aqui (o JSON iria para o bundle).
// Todas as contas são ESTIMATIVAS: nenhuma tabela de construtora imprime renda; banco real decide taxa e prazo.

/** Taxa efetiva anual padrão do financiamento bancário (11,5% a.a., ≈ 0,9112% a.m.). Fração, não porcentagem. */
export const TAXA_ANO = 0.115;
/** Prazo máximo padrão do financiamento bancário (35 anos). */
export const PRAZO_MAX_MESES = 420;
/** Parte da renda que a parcela pode comprometer (regra usual dos bancos: 30%). */
export const COMPROMETIMENTO = 0.3;
/** Sistema usado para calcular a renda necessária. O Samuel ainda decide SAC x Price: trocar só aqui. */
export const MODO_RENDA: 'SAC' | 'PRICE' = 'SAC';

/** Taxa mensal equivalente a uma taxa efetiva anual (aceita 0,115 ou 11,5). */
export function taxaMensal(taxaAno: number = TAXA_ANO): number {
  const a = taxaAno > 1 ? taxaAno / 100 : taxaAno;
  if (!Number.isFinite(a) || a < 0) return 0;
  return Math.pow(1 + a, 1 / 12) - 1;
}

const valido = (saldo: number, meses: number) => Number.isFinite(saldo) && saldo > 0 && Number.isFinite(meses) && meses >= 1;

/** 1ª parcela no SAC (amortização constante + juros do mês sobre o saldo cheio). */
export function parcelaSAC(saldo: number, meses: number = PRAZO_MAX_MESES, taxaAno: number = TAXA_ANO): number {
  if (!valido(saldo, meses)) return 0;
  const n = Math.round(meses);
  return saldo / n + saldo * taxaMensal(taxaAno);
}

/** Parcela fixa na tabela Price. */
export function parcelaPrice(saldo: number, meses: number = PRAZO_MAX_MESES, taxaAno: number = TAXA_ANO): number {
  if (!valido(saldo, meses)) return 0;
  const n = Math.round(meses);
  const i = taxaMensal(taxaAno);
  if (i === 0) return saldo / n;
  return (saldo * i) / (1 - Math.pow(1 + i, -n));
}

/** Parcela bancária no sistema escolhido em MODO_RENDA. */
export function parcelaBanco(saldo: number, meses: number = PRAZO_MAX_MESES, taxaAno: number = TAXA_ANO): number {
  return MODO_RENDA === 'PRICE' ? parcelaPrice(saldo, meses, taxaAno) : parcelaSAC(saldo, meses, taxaAno);
}

/** Renda mensal bruta necessária para a parcela caber em 30% da renda. */
export function rendaNecessaria(parcela: number): number {
  if (!Number.isFinite(parcela) || parcela <= 0) return 0;
  return parcela / COMPROMETIMENTO;
}

/** Arredonda para cima em múltiplos de R$ 100 (como o card mostra). */
export const arredondarRenda = (v: number) => (Number.isFinite(v) && v > 0 ? Math.ceil(v / 100) * 100 : 0);

/** Campos do lançamento que o cálculo usa (o LancCliente do webdesigner já tem todos). */
export type LancBolso = {
  total: number;
  entrada: number;
  parcela: number | null;
  mod: string;
  saldo: { valor: number; tipo?: string } | null;
};

export type ResultadoBolso = {
  cabe: boolean;
  /** Parcela mensal que decide a renda (direto: mensal da tabela; bancário: 1ª parcela estimada do banco). */
  parcela: number;
  /** Quanto falta de entrada para a condição mínima da tabela (0 se já tem). */
  faltaEntrada: number;
  /** Renda estimada para a parcela caber (30%). */
  rendaNecessaria: number;
  /** De onde veio a parcela. */
  base: 'direto' | 'banco';
};

/** Lançamento é pago direto com a construtora (sem banco)? */
export const ehDireto = (l: Pick<LancBolso, 'mod' | 'saldo'>) =>
  l.mod === 'direto' || (/direto|propriet/i.test(l.saldo?.tipo ?? '') && !/banc/i.test(l.saldo?.tipo ?? ''));

/**
 * "Cabe no meu bolso": compara entrada disponível e renda com a condição mínima da tabela.
 * - Direto: a parcela é a mensal da tabela (fixa); entrada a mais não muda a parcela.
 * - Bancário / ambos / saldo final: parcela = 1ª parcela do banco (MODO_RENDA, 420 meses, TAXA_ANO) sobre o
 *   saldo; entrada acima do mínimo abate do saldo. (Mensais de obra são curtas e ficam fora da renda, como no card.)
 */
export function cabeNoBolso(lanc: LancBolso, entradaDisponivel: number, rendaMensal: number): ResultadoBolso {
  const entradaMin = Math.max(0, Number(lanc.entrada) || 0);
  const ent = Number.isFinite(entradaDisponivel) && entradaDisponivel > 0 ? entradaDisponivel : 0;
  const faltaEntrada = Math.max(0, entradaMin - ent);
  const obra = Number(lanc.parcela) || 0;
  let parcela: number;
  let base: ResultadoBolso['base'];
  if (ehDireto(lanc)) {
    parcela = obra;
    base = 'direto';
  } else {
    const extra = Math.max(0, ent - entradaMin);
    const saldo = Math.max(0, (Number(lanc.saldo?.valor) || 0) - extra);
    parcela = parcelaBanco(saldo);
    base = 'banco';
  }
  const renda = rendaNecessaria(parcela);
  const rendaOk = Number(rendaMensal) > 0 && renda <= rendaMensal; // renda Infinity = "não informada"
  return { cabe: faltaEntrada === 0 && (rendaOk || parcela === 0), parcela, faltaEntrada, rendaNecessaria: renda, base };
}

/** Preço por m² (usa a área da unidade de referência; sem área, null). */
export function precoM2(preco: number, area: number | null | undefined): number | null {
  if (!Number.isFinite(preco) || preco <= 0 || !area || !Number.isFinite(area) || area <= 0) return null;
  return preco / area;
}

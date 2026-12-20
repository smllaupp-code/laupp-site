// Frescor do detalhe do imóvel (rev15, 03/12/2026). Funções puras, sem dependências (rodam em node --test e no Worker).
// Problema: o site podia mostrar o detalhe antigo de um imóvel já editado no ImobDeal (ex.: 2207 e 1159).
// Regra: a lista do portal traz `updatedAt` de todos os imóveis; o detalhe também. Se o da lista é MAIS NOVO que o do
// detalhe em mãos, o detalhe está velho: rebusca ignorando memória e borda, e não aceita cópia boa velha.

/** Idade máxima de uma "última cópia boa" do detalhe que NÃO se sabe estar atualizada. */
export const IDADE_MAX_COPIA_DETALHE_MS = 60 * 60 * 1000;

const emMs = (v: unknown): number | undefined => {
  if (typeof v !== 'string' || !v) return undefined;
  const t = Date.parse(v);
  return Number.isFinite(t) ? t : undefined;
};

/** true só quando as DUAS datas existem e a da lista (card) é posterior à do detalhe. Sem data = não afirma. */
export function detalheEstaVelho(atualizadoNaLista: unknown, atualizadoNoDetalhe: unknown): boolean {
  const lista = emMs(atualizadoNaLista);
  const detalhe = emMs(atualizadoNoDetalhe);
  if (lista === undefined || detalhe === undefined) return false;
  return lista > detalhe;
}

/** Lê `updatedAt` de um detalhe bruto (JSON do /portal/building/{id}). */
export function atualizadoDoBruto(bruto: unknown): string | undefined {
  if (typeof bruto !== 'object' || bruto === null) return undefined;
  const v = (bruto as Record<string, unknown>).updatedAt;
  return typeof v === 'string' ? v : undefined;
}

export type OrigemDado = 'api' | 'memoria' | 'borda' | 'copia-boa';

/**
 * A cópia boa (usada só quando a API falhou) pode ser servida?
 * - Se a versão dela é igual ou mais nova que a da lista: sim, está atualizada, não importa a idade.
 * - Se está comprovadamente velha: não.
 * - Sem como comparar (falta data): só se for recente (IDADE_MAX_COPIA_DETALHE_MS).
 */
export function copiaBoaServivel(p: {
  atualizadoNaLista?: unknown;
  atualizadoNaCopia?: unknown;
  obtidoEm?: number;
  agora: number;
  idadeMaxMs?: number;
}): boolean {
  const lista = emMs(p.atualizadoNaLista);
  const copia = emMs(p.atualizadoNaCopia);
  if (lista !== undefined && copia !== undefined) return copia >= lista;
  if (p.obtidoEm === undefined || !Number.isFinite(p.obtidoEm)) return false;
  return p.agora - p.obtidoEm <= (p.idadeMaxMs ?? IDADE_MAX_COPIA_DETALHE_MS);
}

const sem = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Características do CRM que a lista estruturada da Vitrine NÃO cobre. A Vitrine (37 chaves) continua mandando;
 * o que o CRM tem a mais entra num grupo extra, sem repetir (comparação sem acento/caixa, e por inclusão:
 * "Sacada" cobre "Sacada/varanda").
 */
export function caracteristicasExtrasDoCrm(crm: string[], rotulosEstruturados: string[]): string[] {
  const base = rotulosEstruturados.map(sem).filter(Boolean);
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const c of crm) {
    const n = sem(c);
    if (!n || vistos.has(n)) continue;
    if (base.some((b) => b === n || b.includes(n) || n.includes(b))) continue;
    vistos.add(n);
    saida.push(c);
  }
  return saida;
}

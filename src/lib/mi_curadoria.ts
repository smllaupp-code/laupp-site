// 04/12/2026 (ordem do Samuel via engenheiro): imóveis da Market Imóvel (externalCode começa com "MI") ficam FORA do site
// até passarem pela curadoria visual. A LISTA DE APROVADOS (mi_aprovados.json, hoje vazia) desfaz o filtro, um a um.
// Cada item: o externalCode ("MI893") ou o código do CRM (1632). Para desfazer tudo: tirar a chamada em sanitizarPortal.
import aprovados from './mi_aprovados.json';

const APROVADOS = new Set((aprovados as Array<string | number>).map((x) => String(x).trim().toUpperCase()));

/** true = o imóvel NÃO aparece no site (listas, buscas, ficha, sitemap, relacionados). */
export function ocultoPorCuradoriaMI(externalCode: unknown, codigo: unknown): boolean {
  const ext = typeof externalCode === 'string' ? externalCode.trim().toUpperCase() : '';
  if (!ext.startsWith('MI')) return false;
  if (APROVADOS.has(ext)) return false;
  if (codigo !== undefined && codigo !== null && APROVADOS.has(String(codigo).trim().toUpperCase())) return false;
  return true;
}
